-- Esquema inicial: evento único, órdenes con pago por transferencia, tickets con QR.
-- Ejecutar en Supabase: SQL Editor -> pegar y correr (o `supabase db push`).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Configuración del evento (una sola fila)
-- ---------------------------------------------------------------------------
create table public.event_settings (
  id            boolean primary key default true check (id), -- fuerza una única fila
  name          text        not null,
  starts_at     timestamptz not null,
  venue         text        not null,
  capacity      integer     not null check (capacity > 0),
  ticket_price  numeric(12,2) not null check (ticket_price >= 0),
  max_per_order integer     not null default 4 check (max_per_order > 0),
  bank_holder   text        not null,
  bank_cbu      text        not null,
  bank_alias    text        not null,
  bank_cuit     text,
  sales_open    boolean     not null default true,
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Admins: usuarios de Supabase Auth habilitados para el panel y el escaneo
-- ---------------------------------------------------------------------------
create table public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  full_name  text not null,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- Órdenes
-- ---------------------------------------------------------------------------
create type public.order_status as enum (
  'pending_payment',  -- creada, esperando transferencia
  'proof_uploaded',   -- comprador subió comprobante, falta validar
  'completed',        -- pago validado, tickets emitidos
  'cancelled'         -- rechazada o vencida
);

create table public.orders (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique default upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8)),
  access_token   text not null unique default encode(gen_random_bytes(24), 'hex'), -- link privado del comprador
  first_name     text not null check (length(trim(first_name)) > 0),
  last_name      text not null check (length(trim(last_name)) > 0),
  dni            text not null check (dni ~ '^[0-9]{7,9}$'),
  email          text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone          text not null check (length(trim(phone)) >= 6),
  quantity       integer not null check (quantity > 0),
  unit_price     numeric(12,2) not null,
  total_amount   numeric(12,2) generated always as (unit_price * quantity) stored,
  status         public.order_status not null default 'pending_payment',
  proof_path     text,                 -- ruta en el bucket "comprobantes"
  proof_uploaded_at timestamptz,
  reviewed_by    uuid references public.admins(user_id),
  reviewed_at    timestamptz,
  review_note    text,
  email_sent_at  timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index orders_status_idx on public.orders (status, created_at desc);
create index orders_dni_idx    on public.orders (dni);
create index orders_email_idx  on public.orders (lower(email));

-- ---------------------------------------------------------------------------
-- Tickets: uno por entrada; el QR contiene `token`
-- ---------------------------------------------------------------------------
create type public.ticket_status as enum ('valid', 'used', 'void');

create table public.tickets (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders(id) on delete cascade,
  token      text not null unique default encode(gen_random_bytes(24), 'hex'),
  status     public.ticket_status not null default 'valid',
  used_at    timestamptz,
  used_by    uuid references public.admins(user_id),
  created_at timestamptz not null default now()
);

create index tickets_order_idx on public.tickets (order_id);

-- updated_at automático
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.event_settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- RPC: crear orden respetando cupo (se llama desde el servidor)
-- ---------------------------------------------------------------------------
create or replace function public.create_order(
  p_first_name text, p_last_name text, p_dni text,
  p_email text, p_phone text, p_quantity integer
)
returns public.orders
language plpgsql security definer set search_path = public
as $$
declare
  s public.event_settings;
  reserved integer;
  o public.orders;
begin
  -- bloquea la fila de configuración para serializar la creación de órdenes
  select * into s from public.event_settings where id for update;
  if not found then raise exception 'EVENT_NOT_CONFIGURED'; end if;
  if not s.sales_open then raise exception 'SALES_CLOSED'; end if;
  if p_quantity < 1 or p_quantity > s.max_per_order then raise exception 'INVALID_QUANTITY'; end if;

  select coalesce(sum(quantity), 0) into reserved
    from public.orders where status <> 'cancelled';
  if reserved + p_quantity > s.capacity then raise exception 'SOLD_OUT'; end if;

  insert into public.orders (first_name, last_name, dni, email, phone, quantity, unit_price)
  values (trim(p_first_name), trim(p_last_name), p_dni, lower(trim(p_email)), trim(p_phone), p_quantity, s.ticket_price)
  returning * into o;
  return o;
end; $$;

-- ---------------------------------------------------------------------------
-- RPC: aprobar orden -> emite tickets (solo admins)
-- ---------------------------------------------------------------------------
create or replace function public.approve_order(p_order_id uuid)
returns setof public.tickets
language plpgsql security definer set search_path = public
as $$
declare o public.orders;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;

  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if o.status = 'completed' then
    return query select * from public.tickets where order_id = o.id; -- idempotente
    return;
  end if;
  if o.status = 'cancelled' then raise exception 'ORDER_CANCELLED'; end if;

  update public.orders
     set status = 'completed', reviewed_by = auth.uid(), reviewed_at = now()
   where id = o.id;

  return query
    insert into public.tickets (order_id)
    select o.id from generate_series(1, o.quantity)
    returning *;
end; $$;

-- ---------------------------------------------------------------------------
-- RPC: canjear QR en la puerta (atómico, solo admins)
-- ---------------------------------------------------------------------------
create or replace function public.redeem_ticket(p_token text)
returns table (result text, ticket_id uuid, used_at timestamptz,
               first_name text, last_name text, dni text, order_code text)
language plpgsql security definer set search_path = public
as $$
declare t public.tickets; o public.orders;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;

  update public.tickets
     set status = 'used', used_at = now(), used_by = auth.uid()
   where token = p_token and status = 'valid'
  returning * into t;

  if found then
    select * into o from public.orders where id = t.order_id;
    return query select 'ok', t.id, t.used_at, o.first_name, o.last_name, o.dni, o.code;
    return;
  end if;

  select * into t from public.tickets where token = p_token;
  if not found then
    return query select 'not_found', null::uuid, null::timestamptz, null, null, null, null;
    return;
  end if;
  select * into o from public.orders where id = t.order_id;
  return query select case t.status when 'used' then 'already_used' else 'void' end,
                      t.id, t.used_at, o.first_name, o.last_name, o.dni, o.code;
end; $$;

-- ---------------------------------------------------------------------------
-- RLS: el público no lee tablas directo; el servidor usa la service role key.
-- Los admins logueados leen/actualizan desde el panel.
-- ---------------------------------------------------------------------------
alter table public.event_settings enable row level security;
alter table public.admins         enable row level security;
alter table public.orders         enable row level security;
alter table public.tickets        enable row level security;

create policy "settings: lectura pública" on public.event_settings for select using (true);
create policy "settings: admins editan"   on public.event_settings for update using (public.is_admin());

create policy "admins: se ven entre admins" on public.admins for select using (public.is_admin());

create policy "orders: admins leen"      on public.orders for select using (public.is_admin());
create policy "orders: admins actualizan" on public.orders for update using (public.is_admin());

create policy "tickets: admins leen" on public.tickets for select using (public.is_admin());

revoke execute on function public.create_order(text,text,text,text,text,integer) from public, anon, authenticated;
grant  execute on function public.create_order(text,text,text,text,text,integer) to service_role;
revoke execute on function public.approve_order(uuid) from public, anon;
revoke execute on function public.redeem_ticket(text) from public, anon;

-- ---------------------------------------------------------------------------
-- Storage: bucket privado para comprobantes (PDF/imagen, máx. 5 MB)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comprobantes', 'comprobantes', false, 5242880,
        array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;

create policy "comprobantes: admins leen" on storage.objects for select
  using (bucket_id = 'comprobantes' and public.is_admin());

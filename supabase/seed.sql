-- Datos del evento: editá estos valores antes de correrlo.
insert into public.event_settings
  (name, starts_at, venue, capacity, ticket_price, max_per_order,
   bank_holder, bank_cbu, bank_alias, bank_cuit)
values
  ('Nombre del evento', '2026-12-25 21:00-03', 'Lugar del evento', 600, 10000, 4,
   'Titular de la cuenta', '0000000000000000000000', 'ALIAS.DE.LA.CUENTA', '20-00000000-0')
on conflict (id) do update set
  name = excluded.name, starts_at = excluded.starts_at, venue = excluded.venue,
  capacity = excluded.capacity, ticket_price = excluded.ticket_price,
  max_per_order = excluded.max_per_order, bank_holder = excluded.bank_holder,
  bank_cbu = excluded.bank_cbu, bank_alias = excluded.bank_alias, bank_cuit = excluded.bank_cuit;

-- Alta de un admin: primero crealo en Supabase > Authentication > Users,
-- después reemplazá el email y corré:
-- insert into public.admins (user_id, full_name)
-- select id, 'Nombre Apellido' from auth.users where email = 'admin@ejemplo.com';

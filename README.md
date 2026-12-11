# Tickets del evento

Venta de entradas con pago por transferencia, validación manual y QR por email.

**Stack:** Next.js (App Router) · Supabase (Postgres, Auth, Storage) · Resend · Vercel

## Flujo

1. El comprador completa la orden (nombre, apellido, DNI, email, teléfono, cantidad).
2. Ve los datos bancarios y sube el comprobante de transferencia.
3. Un admin revisa el comprobante en el panel y aprueba la orden.
4. Se generan los tickets (uno por entrada) y se envía el QR por email.
5. En la puerta, un admin logueado escanea el QR desde el teléfono y el ticket queda usado.

Estados de orden: `pending_payment` → `proof_uploaded` → `completed` (o `cancelled`).

## Puesta en marcha

1. Crear un proyecto en [Supabase](https://supabase.com).
2. En **SQL Editor**, correr `supabase/migrations/0001_init.sql`.
3. Editar los datos del evento en `supabase/seed.sql` (nombre, fecha, precio, CBU/alias) y correrlo.
4. En **Authentication > Users**, crear un usuario por admin y darle permiso con el `insert into public.admins` del final de `seed.sql`.
5. Copiar `.env.example` a `.env.local` y completar las claves.
6. `npm install && npm run dev`

## Base de datos

| Tabla | Para qué |
| --- | --- |
| `event_settings` | Una fila con datos del evento, cupo (600), precio y datos bancarios |
| `orders` | Órdenes del comprador con estado y ruta del comprobante |
| `tickets` | Una fila por entrada; el QR contiene `token` |
| `admins` | Usuarios de Supabase Auth habilitados para el panel y el escaneo |

Funciones (RPC):

- `create_order(...)`: crea la orden controlando cupo y máximo por orden. Solo desde el servidor.
- `approve_order(order_id)`: marca la orden como completada y emite los tickets. Solo admins, idempotente.
- `redeem_ticket(token)`: canjea un QR de forma atómica. Devuelve `ok`, `already_used`, `void` o `not_found`.

Los comprobantes van al bucket privado `comprobantes` (JPG, PNG, WEBP o PDF, máx. 5 MB).

## Desarrollo local (opcional)

Con Docker instalado podés levantar Supabase local con la migración y el seed ya aplicados:

```bash
npx supabase start
```

Copiá la URL y las claves que imprime a `.env.local`.

## Rutas

- `/`: landing con datos del evento, precio y estado de la venta.
- `/comprar`: formulario de orden (nombre, apellido, DNI, email, teléfono, cantidad).
- `/orden/[token]`: link privado del comprador con datos bancarios, subida del comprobante y estado.

import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Cliente con la secret key: saltea RLS. Usar solo en el servidor
 * (crear órdenes, subir comprobantes, leer la orden del comprador).
 */
export function createServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

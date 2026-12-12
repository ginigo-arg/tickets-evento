import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import type { EventSettings, Order } from "@/lib/types";

export async function getEventSettings(): Promise<EventSettings | null> {
  const supabase = createServiceClient();
  const { data, error } = await supabase.from("event_settings").select("*").maybeSingle();
  if (error) throw error;
  return data;
}

/** Tickets still available: capacity minus every non-cancelled order. */
export async function getRemainingTickets(capacity: number): Promise<number> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("orders")
    .select("quantity")
    .neq("status", "cancelled");
  if (error) throw error;
  const reserved = (data ?? []).reduce((sum, row) => sum + row.quantity, 0);
  return Math.max(capacity - reserved, 0);
}

export async function getOrderByAccessToken(token: string): Promise<Order | null> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("access_token", token)
    .maybeSingle();
  if (error) throw error;
  return data;
}

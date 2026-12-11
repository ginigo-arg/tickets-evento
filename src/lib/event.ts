import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/service";
import type { EventSettings } from "@/lib/types";

export const getEventSettings = cache(async (): Promise<EventSettings | null> => {
  const supabase = createServiceClient();
  const { data } = await supabase.from("event_settings").select("*").maybeSingle();
  return data as EventSettings | null;
});

/** Entradas reservadas por órdenes no canceladas. */
export async function getReservedCount(): Promise<number> {
  const supabase = createServiceClient();
  const { data } = await supabase.from("orders").select("quantity").neq("status", "cancelled");
  return (data ?? []).reduce((sum, o) => sum + (o.quantity as number), 0);
}

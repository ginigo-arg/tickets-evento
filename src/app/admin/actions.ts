"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export interface LoginState {
  error?: string;
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: "Email o contraseña incorrectos." };
  }

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) {
    await supabase.auth.signOut();
    return { error: "Este usuario no tiene permiso de administrador." };
  }

  // Only follow internal admin paths, never an arbitrary URL.
  redirect(next.startsWith("/admin") && !next.startsWith("/admin/login") ? next : "/admin");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function approveOrderAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const orderId = String(formData.get("orderId") ?? "");

  const { error } = await supabase.rpc("approve_order", { p_order_id: orderId });
  if (error) throw new Error(`No se pudo aprobar la orden: ${error.message}`);

  revalidatePath("/admin");
  revalidatePath(`/admin/ordenes/${orderId}`);
}

export async function rejectOrderAction(formData: FormData) {
  const { supabase, userId } = await requireAdmin();
  const orderId = String(formData.get("orderId") ?? "");
  const note = String(formData.get("note") ?? "").trim();

  const { error } = await supabase
    .from("orders")
    .update({
      status: "cancelled",
      reviewed_by: userId,
      reviewed_at: new Date().toISOString(),
      review_note: note || null,
    })
    .eq("id", orderId)
    .in("status", ["pending_payment", "proof_uploaded"]);
  if (error) throw new Error(`No se pudo rechazar la orden: ${error.message}`);

  revalidatePath("/admin");
  revalidatePath(`/admin/ordenes/${orderId}`);
}

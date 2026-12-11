"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/service";

const orderSchema = z.object({
  first_name: z.string().trim().min(1, "Ingresá tu nombre").max(80),
  last_name: z.string().trim().min(1, "Ingresá tu apellido").max(80),
  dni: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .pipe(z.string().regex(/^\d{7,9}$/, "DNI inválido (solo números)")),
  email: z.email("Email inválido").trim().toLowerCase(),
  phone: z.string().trim().min(6, "Teléfono inválido").max(30),
  quantity: z.coerce.number().int().min(1, "Cantidad inválida"),
});

export type OrderFormState = {
  error?: string;
  fieldErrors?: Partial<Record<keyof z.infer<typeof orderSchema>, string>>;
  values?: Record<string, string>;
};

const RPC_ERRORS: Record<string, string> = {
  SOLD_OUT: "No quedan entradas suficientes para esa cantidad.",
  SALES_CLOSED: "La venta está cerrada.",
  INVALID_QUANTITY: "La cantidad elegida no es válida.",
  EVENT_NOT_CONFIGURED: "El evento todavía no está configurado.",
};

export async function createOrder(_: OrderFormState, formData: FormData): Promise<OrderFormState> {
  const values = Object.fromEntries(
    ["first_name", "last_name", "dni", "email", "phone", "quantity"].map((k) => [
      k,
      String(formData.get(k) ?? ""),
    ]),
  );

  const parsed = orderSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: OrderFormState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof typeof fieldErrors;
      fieldErrors[key] ??= issue.message;
    }
    return { fieldErrors, values };
  }

  const d = parsed.data;
  const supabase = createServiceClient();
  const { data, error } = await supabase.rpc("create_order", {
    p_first_name: d.first_name,
    p_last_name: d.last_name,
    p_dni: d.dni,
    p_email: d.email,
    p_phone: d.phone,
    p_quantity: d.quantity,
  });

  if (error || !data) {
    const known = error && Object.keys(RPC_ERRORS).find((k) => error.message.includes(k));
    if (!known) console.error("create_order failed", error);
    return {
      error: known ? RPC_ERRORS[known] : "No pudimos crear la orden. Probá de nuevo.",
      values,
    };
  }

  redirect(`/orden/${data.access_token}`);
}

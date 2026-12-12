"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/service";

export interface OrderFormState {
  error?: string;
  fieldErrors?: Partial<Record<keyof OrderInput, string>>;
  values?: Partial<Record<keyof OrderInput, string>>;
}

const orderSchema = z.object({
  firstName: z.string().trim().min(1, "Ingresá tu nombre"),
  lastName: z.string().trim().min(1, "Ingresá tu apellido"),
  dni: z
    .string()
    .trim()
    .transform((value) => value.replace(/\./g, ""))
    .pipe(z.string().regex(/^[0-9]{7,9}$/, "DNI inválido (solo números)")),
  email: z.string().trim().pipe(z.email("Email inválido")),
  phone: z.string().trim().min(6, "Teléfono inválido"),
  quantity: z.coerce.number().int().min(1, "Elegí al menos una entrada"),
});

type OrderInput = z.infer<typeof orderSchema>;

const RPC_ERRORS: Record<string, string> = {
  SALES_CLOSED: "La venta está cerrada.",
  SOLD_OUT: "No quedan suficientes entradas para esa cantidad.",
  INVALID_QUANTITY: "Cantidad de entradas inválida.",
  EVENT_NOT_CONFIGURED: "El evento todavía no está configurado.",
};

export async function createOrderAction(
  _prev: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  const values = {
    firstName: String(formData.get("firstName") ?? ""),
    lastName: String(formData.get("lastName") ?? ""),
    dni: String(formData.get("dni") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    quantity: String(formData.get("quantity") ?? ""),
  };

  const parsed = orderSchema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: OrderFormState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof OrderInput;
      fieldErrors[key] ??= issue.message;
    }
    return { fieldErrors, values };
  }

  const input = parsed.data;
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .rpc("create_order", {
      p_first_name: input.firstName,
      p_last_name: input.lastName,
      p_dni: input.dni,
      p_email: input.email,
      p_phone: input.phone,
      p_quantity: input.quantity,
    })
    .single<{ access_token: string }>();

  if (error || !data) {
    const known = Object.keys(RPC_ERRORS).find((code) => error?.message.includes(code));
    return {
      error: known ? RPC_ERRORS[known] : "No pudimos crear la orden. Probá de nuevo.",
      values,
    };
  }

  redirect(`/orden/${data.access_token}`);
}

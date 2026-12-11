"use client";

import { useActionState } from "react";
import { createOrder, type OrderFormState } from "./actions";

const FIELDS = [
  { name: "first_name", label: "Nombre", autoComplete: "given-name" },
  { name: "last_name", label: "Apellido", autoComplete: "family-name" },
  { name: "dni", label: "DNI", autoComplete: "off", inputMode: "numeric" as const },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "phone", label: "Teléfono", type: "tel", autoComplete: "tel" },
] as const;

export function OrderForm({ maxPerOrder }: { maxPerOrder: number }) {
  const [state, action, pending] = useActionState<OrderFormState, FormData>(createOrder, {});

  return (
    <form action={action} className="space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <label key={f.name} className={f.name === "email" ? "sm:col-span-2" : ""}>
            <span className="text-sm font-medium">{f.label}</span>
            <input
              name={f.name}
              type={"type" in f ? f.type : "text"}
              autoComplete={f.autoComplete}
              inputMode={"inputMode" in f ? f.inputMode : undefined}
              defaultValue={state.values?.[f.name]}
              required
              className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2.5 outline-none focus:border-foreground"
            />
            {state.fieldErrors?.[f.name] && (
              <span className="mt-1 block text-sm text-red-700">{state.fieldErrors[f.name]}</span>
            )}
          </label>
        ))}
        <label>
          <span className="text-sm font-medium">Cantidad de entradas</span>
          <select
            name="quantity"
            defaultValue={state.values?.quantity ?? "1"}
            className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2.5 outline-none focus:border-foreground"
          >
            {Array.from({ length: maxPerOrder }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          {state.fieldErrors?.quantity && (
            <span className="mt-1 block text-sm text-red-700">{state.fieldErrors.quantity}</span>
          )}
        </label>
      </div>

      {state.error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-accent px-6 py-3 font-medium text-background transition hover:opacity-85 disabled:opacity-50"
      >
        {pending ? "Generando orden…" : "Generar orden de compra"}
      </button>
    </form>
  );
}

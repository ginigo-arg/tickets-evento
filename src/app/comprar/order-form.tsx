"use client";

import { useActionState } from "react";
import { createOrderAction, type OrderFormState } from "./actions";

interface OrderFormProps {
  maxPerOrder: number;
  unitPrice: number;
}

const initialState: OrderFormState = {};

export function OrderForm({ maxPerOrder, unitPrice }: OrderFormProps) {
  const [state, formAction, pending] = useActionState(createOrderAction, initialState);
  const values = state.values ?? {};
  const errors = state.fieldErrors ?? {};
  const priceFormatter = new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  });

  return (
    <form action={formAction} className="mt-8 grid gap-5 sm:grid-cols-2">
      <Field label="Nombre" name="firstName" autoComplete="given-name" defaultValue={values.firstName} error={errors.firstName} />
      <Field label="Apellido" name="lastName" autoComplete="family-name" defaultValue={values.lastName} error={errors.lastName} />
      <Field label="DNI" name="dni" inputMode="numeric" defaultValue={values.dni} error={errors.dni} />
      <Field label="Teléfono" name="phone" type="tel" autoComplete="tel" defaultValue={values.phone} error={errors.phone} />
      <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={values.email} error={errors.email} className="sm:col-span-2" />

      <label className="flex flex-col gap-1.5 sm:col-span-2">
        <span className="text-sm font-medium">Cantidad de entradas</span>
        <select
          name="quantity"
          defaultValue={values.quantity ?? "1"}
          className="h-11 rounded-md border border-border bg-white px-3"
        >
          {Array.from({ length: maxPerOrder }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n} × {priceFormatter.format(unitPrice)} = {priceFormatter.format(n * unitPrice)}
            </option>
          ))}
        </select>
        {errors.quantity && <span className="text-sm text-red-600">{errors.quantity}</span>}
      </label>

      {state.error && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="h-12 rounded-md bg-accent px-6 font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50 sm:col-span-2"
      >
        {pending ? "Creando orden…" : "Continuar al pago"}
      </button>
    </form>
  );
}

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  name: string;
  error?: string;
}

function Field({ label, error, className, ...input }: FieldProps) {
  return (
    <label className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      <span className="text-sm font-medium">{label}</span>
      <input
        required
        aria-invalid={Boolean(error)}
        className="h-11 rounded-md border border-border bg-white px-3 aria-invalid:border-red-500"
        {...input}
      />
      {error && <span className="text-sm text-red-600">{error}</span>}
    </label>
  );
}

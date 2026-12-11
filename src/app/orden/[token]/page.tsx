import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CopyField } from "@/components/copy-field";
import { getEventSettings } from "@/lib/event";
import { formatMoney } from "@/lib/format";
import { createServiceClient } from "@/lib/supabase/service";
import type { Order } from "@/lib/types";
import { ProofUpload } from "./proof-upload";

export const metadata = { robots: { index: false } };

async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{48}$/.test(token)) notFound();

  const supabase = createServiceClient();
  const [{ data }, event] = await Promise.all([
    supabase.from("orders").select("*").eq("access_token", token).maybeSingle(),
    getEventSettings(),
  ]);
  const order = data as Order | null;
  if (!order || !event) notFound();

  const canUpload = order.status === "pending_payment" || order.status === "proof_uploaded";

  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-6 py-16">
      <p className="text-sm uppercase tracking-widest text-muted">Orden #{order.code}</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">
        {order.status === "pending_payment" && "Falta tu transferencia"}
        {order.status === "proof_uploaded" && "Estamos validando tu pago"}
        {order.status === "completed" && "¡Pago confirmado!"}
        {order.status === "cancelled" && "Orden cancelada"}
      </h1>
      <p className="mt-2 text-muted">
        {order.status === "pending_payment" &&
          "Transferí el monto exacto y subí el comprobante abajo."}
        {order.status === "proof_uploaded" &&
          "Recibimos tu comprobante. Cuando validemos el pago te enviamos las entradas por email."}
        {order.status === "completed" && `Te enviamos las entradas con el QR a ${order.email}.`}
        {order.status === "cancelled" &&
          (order.review_note ?? "Si creés que es un error, escribinos.")}
      </p>

      <section className="mt-10 rounded-2xl border border-border bg-white p-6">
        <div className="flex items-baseline justify-between">
          <p className="text-muted">
            {order.quantity} {order.quantity === 1 ? "entrada" : "entradas"} · {event.name}
          </p>
          <p className="text-2xl font-semibold">{formatMoney(order.total_amount)}</p>
        </div>
        <p className="mt-1 text-sm text-muted">
          {order.first_name} {order.last_name} · DNI {order.dni}
        </p>
      </section>

      {canUpload && (
        <>
          <section className="mt-8">
            <h2 className="font-semibold">Datos para la transferencia</h2>
            <div className="mt-3 divide-y divide-border rounded-2xl border border-border bg-white px-6">
              <CopyField label="Monto" value={String(order.total_amount)} />
              <CopyField label="Alias" value={event.bank_alias} />
              <CopyField label="CBU / CVU" value={event.bank_cbu} />
              <div className="py-3">
                <p className="text-xs uppercase tracking-wide text-muted">Titular</p>
                <p>
                  {event.bank_holder}
                  {event.bank_cuit && ` · CUIT ${event.bank_cuit}`}
                </p>
              </div>
            </div>
          </section>

          <section className="mt-8">
            <h2 className="font-semibold">Comprobante</h2>
            <div className="mt-3">
              <ProofUpload accessToken={token} hasProof={Boolean(order.proof_path)} />
            </div>
          </section>

          <p className="mt-10 text-sm text-muted">
            Guardá este link: es la única forma de volver a tu orden.
          </p>
        </>
      )}
    </main>
  );
}

export default function Page({ params }: PageProps<"/orden/[token]">) {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-2xl flex-1 px-6 py-24 text-muted">Cargando…</main>}>
      <OrderPage params={params} />
    </Suspense>
  );
}

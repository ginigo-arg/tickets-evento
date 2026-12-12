import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getEventSettings, getOrderByAccessToken } from "@/lib/event";
import { formatPrice } from "@/lib/format";
import { ORDER_STATUS_LABEL } from "@/lib/types";
import { ProofForm } from "./proof-form";

export default function OrderPage({ params }: PageProps<"/orden/[token]">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
      <Suspense fallback={<p className="text-muted">Cargando orden…</p>}>
        <OrderDetails params={params} />
      </Suspense>
    </main>
  );
}

async function OrderDetails({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [order, event] = await Promise.all([getOrderByAccessToken(token), getEventSettings()]);
  if (!order || !event) notFound();

  const awaitingPayment = order.status === "pending_payment";
  const acceptsProof = awaitingPayment || order.status === "proof_uploaded";

  return (
    <>
      <p className="text-sm text-muted">Orden {order.code}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        {awaitingPayment ? "Falta la transferencia" : ORDER_STATUS_LABEL[order.status]}
      </h1>
      <p className="mt-2 text-muted">
        Guardá este link: es la única forma de volver a tu orden.
      </p>

      <dl className="mt-8 grid gap-4 border-y border-border py-6 sm:grid-cols-2">
        <Row label="A nombre de" value={`${order.first_name} ${order.last_name}`} />
        <Row label="Entradas" value={String(order.quantity)} />
        <Row label="Estado" value={ORDER_STATUS_LABEL[order.status]} />
        <Row label="Total a transferir" value={formatPrice(Number(order.total_amount))} strong />
      </dl>

      {awaitingPayment && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">Datos para la transferencia</h2>
          <dl className="mt-4 grid gap-3 rounded-md border border-border bg-white p-5">
            <Row label="Titular" value={event.bank_holder} />
            <Row label="CBU" value={event.bank_cbu} mono />
            <Row label="Alias" value={event.bank_alias} mono />
            {event.bank_cuit && <Row label="CUIT" value={event.bank_cuit} mono />}
          </dl>
        </section>
      )}

      {acceptsProof && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">
            {awaitingPayment ? "Subí el comprobante" : "Comprobante recibido"}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {awaitingPayment
              ? "Cuando hagas la transferencia, subí el comprobante acá."
              : "Lo estamos revisando. Cuando lo aprobemos te llegan las entradas por email. Si te equivocaste de archivo, podés reemplazarlo."}
          </p>
          <ProofForm token={token} replacing={!awaitingPayment} />
        </section>
      )}
    </>
  );
}

function Row({
  label,
  value,
  mono,
  strong,
}: {
  label: string;
  value: string;
  mono?: boolean;
  strong?: boolean;
}) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`mt-1 ${mono ? "font-mono" : ""} ${strong ? "text-xl font-semibold" : "font-medium"}`}>
        {value}
      </dd>
    </div>
  );
}

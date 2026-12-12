import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime, formatPrice } from "@/lib/format";
import { ORDER_STATUS_LABEL, type Order, type Ticket } from "@/lib/types";
import { approveOrderAction, rejectOrderAction } from "../../actions";
import { AdminHeader } from "../../admin-header";

const PROOF_URL_TTL_SECONDS = 10 * 60;

export default function AdminOrderPage({ params }: PageProps<"/admin/ordenes/[id]">) {
  return (
    <>
      <AdminHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <Link href="/admin" className="text-sm text-muted hover:text-foreground">
          ← Órdenes
        </Link>
        <Suspense fallback={<p className="mt-6 text-muted">Cargando orden…</p>}>
          <OrderDetail params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;

  const { data: order } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle<Order>();
  if (!order) notFound();

  const [{ data: tickets }, proof] = await Promise.all([
    supabase.from("tickets").select("*").eq("order_id", order.id).returns<Ticket[]>(),
    order.proof_path
      ? supabase.storage.from("comprobantes").createSignedUrl(order.proof_path, PROOF_URL_TTL_SECONDS)
      : Promise.resolve(null),
  ]);
  const proofUrl = proof?.data?.signedUrl ?? null;
  const isPdf = order.proof_path?.endsWith(".pdf") ?? false;
  const reviewable = order.status === "pending_payment" || order.status === "proof_uploaded";

  return (
    <div className="mt-4 grid gap-10 lg:grid-cols-[1fr_1.2fr]">
      <section>
        <p className="font-mono text-sm text-muted">Orden {order.code}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          {order.first_name} {order.last_name}
        </h1>
        <p className="mt-1 font-medium">{ORDER_STATUS_LABEL[order.status]}</p>

        <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-border py-6 text-sm">
          <Row label="DNI" value={order.dni} />
          <Row label="Teléfono" value={order.phone} />
          <Row label="Email" value={order.email} wide />
          <Row label="Entradas" value={String(order.quantity)} />
          <Row label="Total" value={formatPrice(Number(order.total_amount))} />
          <Row label="Creada" value={formatDateTime(order.created_at)} />
          <Row
            label="Comprobante"
            value={order.proof_uploaded_at ? formatDateTime(order.proof_uploaded_at) : "Sin cargar"}
          />
          {order.reviewed_at && <Row label="Revisada" value={formatDateTime(order.reviewed_at)} />}
          {order.review_note && <Row label="Nota" value={order.review_note} wide />}
        </dl>

        {reviewable && (
          <div className="mt-6 flex flex-col gap-4">
            <form action={approveOrderAction}>
              <input type="hidden" name="orderId" value={order.id} />
              <button
                type="submit"
                disabled={order.status !== "proof_uploaded"}
                className="h-11 w-full rounded-md bg-green-700 px-6 font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                Aprobar y emitir {order.quantity} {order.quantity === 1 ? "entrada" : "entradas"}
              </button>
              {order.status !== "proof_uploaded" && (
                <p className="mt-2 text-sm text-muted">Se puede aprobar cuando haya un comprobante.</p>
              )}
            </form>

            <form action={rejectOrderAction} className="flex flex-col gap-2">
              <input type="hidden" name="orderId" value={order.id} />
              <input
                name="note"
                placeholder="Motivo del rechazo (opcional)"
                className="h-11 rounded-md border border-border bg-white px-3 text-sm"
              />
              <button
                type="submit"
                className="h-11 rounded-md border border-red-300 px-6 font-medium text-red-700 hover:bg-red-50"
              >
                Rechazar orden
              </button>
            </form>
          </div>
        )}

        {tickets && tickets.length > 0 && (
          <div className="mt-8">
            <h2 className="font-semibold">Entradas emitidas</h2>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {tickets.map((ticket, i) => (
                <li key={ticket.id} className="flex justify-between rounded-md border border-border bg-white px-3 py-2">
                  <span>Entrada {i + 1}</span>
                  <span className="text-muted">
                    {ticket.status === "used" && ticket.used_at
                      ? `Usada ${formatDateTime(ticket.used_at)}`
                      : ticket.status === "void"
                        ? "Anulada"
                        : "Válida"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section>
        <h2 className="font-semibold">Comprobante</h2>
        {!proofUrl ? (
          <p className="mt-3 text-sm text-muted">El comprador todavía no subió el comprobante.</p>
        ) : (
          <div className="mt-3">
            {isPdf ? (
              <iframe src={proofUrl} title="Comprobante" className="h-[600px] w-full rounded-md border border-border" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL, not worth optimizing
              <img src={proofUrl} alt="Comprobante de transferencia" className="w-full rounded-md border border-border" />
            )}
            <a href={proofUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm underline">
              Abrir en otra pestaña
            </a>
          </div>
        )}
      </section>
    </div>
  );
}

function Row({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : undefined}>
      <dt className="text-muted">{label}</dt>
      <dd className="mt-0.5 font-medium break-words">{value}</dd>
    </div>
  );
}

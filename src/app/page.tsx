import Link from "next/link";
import { Suspense } from "react";
import { getEventSettings, getRemainingTickets } from "@/lib/event";
import { formatEventDate, formatPrice } from "@/lib/format";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-24">
      <Suspense fallback={<p className="text-muted">Cargando evento…</p>}>
        <EventDetails />
      </Suspense>
    </main>
  );
}

async function EventDetails() {
  const event = await getEventSettings();

  if (!event) {
    return (
      <>
        <h1 className="text-4xl font-semibold tracking-tight">Entradas del evento</h1>
        <p className="mt-4 text-muted">El evento todavía no está configurado.</p>
      </>
    );
  }

  const remaining = await getRemainingTickets(event.capacity);
  const canBuy = event.sales_open && remaining > 0;

  return (
    <>
      <h1 className="text-4xl font-semibold tracking-tight">{event.name}</h1>
      <dl className="mt-8 grid gap-4 border-y border-border py-6 sm:grid-cols-2">
        <Detail label="Fecha" value={formatEventDate(event.starts_at)} />
        <Detail label="Lugar" value={event.venue} />
        <Detail label="Precio" value={formatPrice(Number(event.ticket_price))} />
        <Detail label="Máximo por compra" value={`${event.max_per_order} entradas`} />
      </dl>

      <div className="mt-8">
        {canBuy ? (
          <Link
            href="/comprar"
            className="inline-flex h-12 items-center rounded-md bg-accent px-6 font-medium text-background transition-opacity hover:opacity-90"
          >
            Comprar entradas
          </Link>
        ) : (
          <p className="font-medium">
            {event.sales_open ? "Entradas agotadas" : "La venta está cerrada"}
          </p>
        )}
      </div>
    </>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 font-medium first-letter:uppercase">{value}</dd>
    </div>
  );
}

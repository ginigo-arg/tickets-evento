import { Suspense } from "react";
import Link from "next/link";
import { getEventSettings, getReservedCount } from "@/lib/event";
import { formatEventDate, formatMoney } from "@/lib/format";

async function Home() {
  const event = await getEventSettings();

  if (!event) {
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-24">
        <h1 className="text-3xl font-semibold tracking-tight">Próximamente</h1>
        <p className="mt-3 text-muted">La venta de entradas abre muy pronto.</p>
      </main>
    );
  }

  const reserved = await getReservedCount();
  const soldOut = reserved >= event.capacity;
  const canBuy = event.sales_open && !soldOut;

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16 sm:py-24">
      <section>
        <p className="text-sm uppercase tracking-widest text-muted">
          {formatEventDate(event.starts_at)}
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{event.name}</h1>
        <p className="mt-3 text-lg text-muted">{event.venue}</p>

        <div className="mt-10 flex flex-col gap-4 border-y border-border py-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-muted">Entrada general</p>
            <p className="text-2xl font-semibold">{formatMoney(event.ticket_price)}</p>
          </div>
          {canBuy ? (
            <Link
              href="/comprar"
              className="rounded-full bg-accent px-6 py-3 text-center font-medium text-background transition hover:opacity-85"
            >
              Comprar entrada
            </Link>
          ) : (
            <span className="rounded-full border border-border px-6 py-3 text-center font-medium text-muted">
              {soldOut ? "Entradas agotadas" : "Venta cerrada"}
            </span>
          )}
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-lg font-semibold">Cómo comprar</h2>
        <ol className="mt-6 space-y-6">
          {[
            ["Completá tus datos", "Nombre, DNI, email y teléfono. Se genera tu orden de compra."],
            ["Transferí y subí el comprobante", "Te mostramos los datos bancarios y el monto exacto."],
            ["Recibí tu QR por email", "Cuando validamos el pago, te enviamos la entrada con el QR."],
          ].map(([title, text], i) => (
            <li key={title} className="flex gap-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-sm">
                {i + 1}
              </span>
              <div>
                <p className="font-medium">{title}</p>
                <p className="text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <footer className="mt-24 text-sm text-muted">
        Presentá el QR en la entrada junto con tu DNI.
      </footer>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-2xl flex-1 px-6 py-24 text-muted">Cargando…</main>}>
      <Home />
    </Suspense>
  );
}

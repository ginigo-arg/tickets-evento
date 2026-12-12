import Link from "next/link";
import { Suspense } from "react";
import { getEventSettings, getRemainingTickets } from "@/lib/event";
import { OrderForm } from "./order-form";

export default function BuyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
      <Link href="/" className="text-sm text-muted hover:text-foreground">
        ← Volver
      </Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Comprar entradas</h1>
      <Suspense fallback={<p className="mt-8 text-muted">Cargando…</p>}>
        <BuyForm />
      </Suspense>
    </main>
  );
}

async function BuyForm() {
  const event = await getEventSettings();
  if (!event || !event.sales_open) {
    return <p className="mt-8 text-muted">La venta no está disponible.</p>;
  }

  const remaining = await getRemainingTickets(event.capacity);
  if (remaining === 0) {
    return <p className="mt-8 font-medium">Entradas agotadas.</p>;
  }

  return (
    <>
      <p className="mt-2 text-muted">
        Completá tus datos. En el próximo paso vas a ver los datos para la transferencia.
      </p>
      <OrderForm
        maxPerOrder={Math.min(event.max_per_order, remaining)}
        unitPrice={Number(event.ticket_price)}
      />
    </>
  );
}

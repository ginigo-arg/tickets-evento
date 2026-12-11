import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getEventSettings } from "@/lib/event";
import { formatMoney } from "@/lib/format";
import { OrderForm } from "./order-form";

async function ComprarPage() {
  const event = await getEventSettings();
  if (!event || !event.sales_open) redirect("/");

  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-6 py-16">
      <Link href="/" className="text-sm text-muted hover:text-foreground">
        ← Volver
      </Link>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">Tus datos</h1>
      <p className="mt-2 text-muted">
        {event.name} · {formatMoney(event.ticket_price)} por entrada. Las entradas son nominales
        al titular de la orden.
      </p>
      <div className="mt-10">
        <OrderForm maxPerOrder={event.max_per_order} />
      </div>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-2xl flex-1 px-6 py-24 text-muted">Cargando…</main>}>
      <ComprarPage />
    </Suspense>
  );
}

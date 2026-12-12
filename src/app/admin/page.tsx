import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { formatPrice } from "@/lib/format";
import { ORDER_STATUS_LABEL, type Order, type OrderStatus } from "@/lib/types";
import { AdminHeader } from "./admin-header";

const FILTERS: { value: OrderStatus | "todas"; label: string }[] = [
  { value: "proof_uploaded", label: "Para revisar" },
  { value: "pending_payment", label: "Esperando pago" },
  { value: "completed", label: "Completadas" },
  { value: "cancelled", label: "Canceladas" },
  { value: "todas", label: "Todas" },
];

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <AdminHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">Órdenes</h1>
        <Suspense fallback={<p className="mt-6 text-muted">Cargando órdenes…</p>}>
          <OrderList searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function OrderList({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const status =
    FILTERS.find((f) => f.value === params.estado)?.value ?? "proof_uploaded";

  let query = supabase
    .from("orders")
    .select("id, code, first_name, last_name, dni, quantity, total_amount, status, created_at")
    .order("created_at", { ascending: false });
  if (status !== "todas") query = query.eq("status", status);

  const { data, error } = await query.returns<Order[]>();
  if (error) throw error;

  return (
    <>
      <nav className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={`/admin?estado=${filter.value}`}
            className={`rounded-full border px-3 py-1 text-sm ${
              filter.value === status
                ? "border-accent bg-accent text-background"
                : "border-border hover:border-foreground"
            }`}
          >
            {filter.label}
          </Link>
        ))}
      </nav>

      {data.length === 0 ? (
        <p className="mt-8 text-muted">No hay órdenes en este estado.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-md border border-border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Código</th>
                <th className="px-4 py-3 font-medium">Comprador</th>
                <th className="px-4 py-3 font-medium">DNI</th>
                <th className="px-4 py-3 font-medium">Entradas</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.map((order) => (
                <tr key={order.id} className="border-b border-border last:border-0 hover:bg-background">
                  <td className="px-4 py-3 font-mono">
                    <Link href={`/admin/ordenes/${order.id}`} className="underline underline-offset-2">
                      {order.code}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {order.first_name} {order.last_name}
                  </td>
                  <td className="px-4 py-3">{order.dni}</td>
                  <td className="px-4 py-3">{order.quantity}</td>
                  <td className="px-4 py-3">{formatPrice(Number(order.total_amount))}</td>
                  <td className="px-4 py-3">{ORDER_STATUS_LABEL[order.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

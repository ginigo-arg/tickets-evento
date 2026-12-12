import { Suspense } from "react";
import { LoginForm } from "./login-form";

export default function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="mx-auto w-full max-w-sm flex-1 px-6 py-24">
      <h1 className="text-2xl font-semibold tracking-tight">Panel de administración</h1>
      <Suspense>
        <LoginFormWithParams searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginFormWithParams({
  searchParams,
}: {
  searchParams: PageProps<"/admin/login">["searchParams"];
}) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : "/admin";
  const initialError =
    params.error === "no-autorizado" ? "Este usuario no tiene permiso de administrador." : undefined;

  return <LoginForm next={next} initialError={initialError} />;
}

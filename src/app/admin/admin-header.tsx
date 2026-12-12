import Link from "next/link";
import { logoutAction } from "./actions";

export function AdminHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-6">
        <Link href="/admin" className="font-semibold">
          Panel
        </Link>
        <form action={logoutAction}>
          <button type="submit" className="text-sm text-muted hover:text-foreground">
            Cerrar sesión
          </button>
        </form>
      </div>
    </header>
  );
}

import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

// Chequeo optimista de sesión. La autorización real (ser admin) se valida
// en el servidor y en la base con is_admin().
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: ["/admin/:path*"],
};

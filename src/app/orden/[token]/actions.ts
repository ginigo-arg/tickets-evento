"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/service";

const BUCKET = "comprobantes";
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};
const UPLOADABLE = ["pending_payment", "proof_uploaded"];

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

async function findOrder(accessToken: string) {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("orders")
    .select("id, status")
    .eq("access_token", accessToken)
    .maybeSingle();
  return { supabase, order: data };
}

/** Paso 1 de la subida: valida y devuelve una URL firmada para subir directo a Storage. */
export async function requestProofUpload(
  accessToken: string,
  file: { type: string; size: number },
): Promise<Result<{ path: string; token: string }>> {
  const ext = ALLOWED[file.type];
  if (!ext) return { ok: false, error: "Formato no permitido. Usá JPG, PNG, WEBP o PDF." };
  if (file.size > MAX_BYTES) return { ok: false, error: "El archivo supera los 5 MB." };

  const { supabase, order } = await findOrder(accessToken);
  if (!order) return { ok: false, error: "Orden no encontrada." };
  if (!UPLOADABLE.includes(order.status))
    return { ok: false, error: "Esta orden ya no acepta comprobantes." };

  const path = `${order.id}/${Date.now()}.${ext}`;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) {
    console.error("createSignedUploadUrl failed", error);
    return { ok: false, error: "No pudimos preparar la subida. Probá de nuevo." };
  }
  return { ok: true, data: { path: data.path, token: data.token } };
}

/** Paso 2: confirma que el archivo existe y marca la orden con comprobante cargado. */
export async function confirmProofUpload(accessToken: string, path: string): Promise<Result<null>> {
  const { supabase, order } = await findOrder(accessToken);
  if (!order) return { ok: false, error: "Orden no encontrada." };
  if (!path.startsWith(`${order.id}/`) || path.includes(".."))
    return { ok: false, error: "Archivo inválido." };
  if (!UPLOADABLE.includes(order.status))
    return { ok: false, error: "Esta orden ya no acepta comprobantes." };

  const [folder, name] = path.split("/");
  const { data: files } = await supabase.storage.from(BUCKET).list(folder, { search: name });
  if (!files?.some((f) => f.name === name))
    return { ok: false, error: "No encontramos el archivo subido. Probá de nuevo." };

  const { error } = await supabase
    .from("orders")
    .update({ proof_path: path, proof_uploaded_at: new Date().toISOString(), status: "proof_uploaded" })
    .eq("id", order.id)
    .in("status", UPLOADABLE);
  if (error) {
    console.error("confirmProofUpload update failed", error);
    return { ok: false, error: "No pudimos guardar el comprobante. Probá de nuevo." };
  }

  revalidatePath(`/orden/${accessToken}`);
  return { ok: true, data: null };
}

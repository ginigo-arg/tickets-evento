"use server";

import { revalidatePath } from "next/cache";
import { getOrderByAccessToken } from "@/lib/event";
import { createServiceClient } from "@/lib/supabase/service";

export interface ProofFormState {
  error?: string;
  success?: boolean;
}

const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export async function uploadProofAction(
  _prev: ProofFormState,
  formData: FormData,
): Promise<ProofFormState> {
  const token = String(formData.get("token") ?? "");
  const file = formData.get("proof");

  if (!(file instanceof File) || file.size === 0) {
    return { error: "Elegí el archivo del comprobante." };
  }
  const extension = ALLOWED_TYPES[file.type];
  if (!extension) {
    return { error: "El comprobante tiene que ser JPG, PNG, WEBP o PDF." };
  }
  if (file.size > MAX_PROOF_BYTES) {
    return { error: "El archivo pesa más de 5 MB." };
  }

  // The access token is the buyer's only credential: always resolve the order from it.
  const order = await getOrderByAccessToken(token);
  if (!order) {
    return { error: "No encontramos la orden." };
  }
  if (order.status !== "pending_payment" && order.status !== "proof_uploaded") {
    return { error: "Esta orden ya no acepta comprobantes." };
  }

  const supabase = createServiceClient();
  const path = `${order.id}/${Date.now()}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from("comprobantes")
    .upload(path, file, { contentType: file.type });
  if (uploadError) {
    return { error: "No pudimos subir el archivo. Probá de nuevo." };
  }

  const { error: updateError } = await supabase
    .from("orders")
    .update({
      proof_path: path,
      proof_uploaded_at: new Date().toISOString(),
      status: "proof_uploaded",
    })
    .eq("id", order.id)
    .in("status", ["pending_payment", "proof_uploaded"]);

  if (updateError) {
    await supabase.storage.from("comprobantes").remove([path]);
    return { error: "No pudimos guardar el comprobante. Probá de nuevo." };
  }

  // A replaced proof is no longer needed.
  if (order.proof_path && order.proof_path !== path) {
    await supabase.storage.from("comprobantes").remove([order.proof_path]);
  }

  revalidatePath(`/orden/${token}`);
  return { success: true };
}

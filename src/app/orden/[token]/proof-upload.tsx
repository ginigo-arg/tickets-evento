"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { confirmProofUpload, requestProofUpload } from "./actions";

export function ProofUpload({ accessToken, hasProof }: { accessToken: string; hasProof: boolean }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<"idle" | "uploading" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const file = inputRef.current?.files?.[0];
    if (!file) return setError("Elegí un archivo.");
    setError(null);
    setStatus("uploading");

    const signed = await requestProofUpload(accessToken, { type: file.type, size: file.size });
    if (!signed.ok) {
      setStatus("idle");
      return setError(signed.error);
    }

    const { error: upErr } = await createClient()
      .storage.from("comprobantes")
      .uploadToSignedUrl(signed.data.path, signed.data.token, file, { contentType: file.type });
    if (upErr) {
      setStatus("idle");
      return setError("Falló la subida del archivo. Probá de nuevo.");
    }

    const confirmed = await confirmProofUpload(accessToken, signed.data.path);
    if (!confirmed.ok) {
      setStatus("idle");
      return setError(confirmed.error);
    }
    setStatus("done");
    if (inputRef.current) inputRef.current.value = "";
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        className="block w-full text-sm file:mr-4 file:rounded-full file:border file:border-border file:bg-white file:px-4 file:py-2 file:text-sm file:font-medium"
      />
      <p className="text-xs text-muted">JPG, PNG, WEBP o PDF. Máximo 5 MB.</p>
      {error && <p className="text-sm text-red-700">{error}</p>}
      {status === "done" && <p className="text-sm text-green-800">¡Comprobante recibido!</p>}
      <button
        type="submit"
        disabled={status === "uploading"}
        className="w-full rounded-full bg-accent px-6 py-3 font-medium text-background transition hover:opacity-85 disabled:opacity-50"
      >
        {status === "uploading" ? "Subiendo…" : hasProof ? "Reemplazar comprobante" : "Subir comprobante"}
      </button>
    </form>
  );
}

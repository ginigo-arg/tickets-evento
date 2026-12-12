"use client";

import { useActionState } from "react";
import { uploadProofAction, type ProofFormState } from "./actions";

const initialState: ProofFormState = {};

export function ProofForm({ token, replacing }: { token: string; replacing: boolean }) {
  const [state, formAction, pending] = useActionState(uploadProofAction, initialState);

  return (
    <form action={formAction} className="mt-4 flex flex-col gap-3">
      <input type="hidden" name="token" value={token} />
      <input
        type="file"
        name="proof"
        required
        accept="image/jpeg,image/png,image/webp,application/pdf"
        className="rounded-md border border-border bg-white p-3 text-sm file:mr-4 file:rounded file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-background"
      />
      <p className="text-sm text-muted">JPG, PNG, WEBP o PDF. Máximo 5 MB.</p>

      {state.error && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="h-12 rounded-md bg-accent px-6 font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Subiendo…" : replacing ? "Reemplazar comprobante" : "Subir comprobante"}
      </button>
    </form>
  );
}

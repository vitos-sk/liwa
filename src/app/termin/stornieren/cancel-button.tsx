"use client";

import { useActionState } from "react";
import Link from "next/link";
import { cancelBooking } from "./actions";

export function CancelButton({ token }: { token: string }) {
  const [state, action, pending] = useActionState(cancelBooking, null);

  if (state === "ok") {
    return (
      <div role="status" className="pt-4">
        <p className="text-ink font-medium">Ihr Termin wurde storniert. Danke, dass Sie Bescheid gegeben haben.</p>
        <p className="mt-2">
          <Link href="/#termin">Neuen Termin buchen</Link>
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="pt-4">
      <input type="hidden" name="token" value={token} />
      <button type="submit" className="btn btn-ghost" disabled={pending}>
        {pending ? "Wird storniert …" : "Termin stornieren"}
      </button>
      {state === "error" && (
        <p role="alert" className="mt-3 text-[0.875rem] text-red-800">
          Das hat nicht geklappt. Bitte rufen Sie uns kurz an.
        </p>
      )}
    </form>
  );
}

"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "@/components/toast";

export type FormResult = { ok: boolean; message: string; at?: number } | null;
type Action = (prev: FormResult, fd: FormData) => Promise<FormResult>;

/** Formular mit Rückmeldung als kleine Meldung ("Gespeichert"), Fehler direkt darunter. */
export function AdminForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  confirm,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  /** Sicherheitsabfrage vor dem Absenden */
  confirm?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state?.at) return;
    if (state.ok) {
      toast({ title: state.message });
      if (resetOnSuccess) ref.current?.reset();
    }
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={ref}
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
      {state && !state.ok && (
        <p role="alert" className="col-span-full mt-2 rounded-md bg-[#fbf1ef] px-4 py-3 text-[0.875rem] text-[#a3392c]">
          {state.message}
        </p>
      )}
    </form>
  );
}

export function Submit({
  children,
  className = "btn btn-primary btn-sm",
  pendingLabel,
}: {
  children: React.ReactNode;
  className?: string;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? (pendingLabel ?? "…") : children}
    </button>
  );
}

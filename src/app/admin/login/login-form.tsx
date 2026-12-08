"use client";

import { useActionState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { sendMagicLink, type LoginState } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(sendMagicLink, { status: "idle" });

  return (
    <AnimatePresence mode="wait">
      {state.status === "sent" ? (
        <motion.p
          key="sent"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-paper mt-10 rounded-2xl p-6"
          role="status"
        >
          Falls ein Konto mit dieser Adresse existiert, ist der Link unterwegs. Bitte prüfen Sie Ihr Postfach.
        </motion.p>
      ) : (
        <motion.form key="form" action={action} exit={{ opacity: 0 }} className="mt-10 flex flex-col gap-3">
          <label htmlFor="email" className="sr-only">
            E-Mail
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="E-Mail"
            className="bg-paper h-14 rounded-xl px-4 outline-none focus:shadow-[inset_0_0_0_1.5px_var(--color-gold)]"
          />
          <button type="submit" className="btn btn-gold" disabled={pending}>
            {pending ? "Wird gesendet …" : "Link senden"}
          </button>
          {state.status === "error" && (
            <p role="alert" className="text-[0.875rem] text-red-800">
              {state.message}
            </p>
          )}
        </motion.form>
      )}
    </AnimatePresence>
  );
}

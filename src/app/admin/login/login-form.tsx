"use client";

import { useActionState, useState } from "react";
import { signInAction, type LoginState } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signInAction, { status: "idle" });
  const [show, setShow] = useState(false);

  return (
    <form action={action} className="mt-10 flex flex-col gap-3">
      <label className="text-muted text-[0.8125rem]" htmlFor="user">
        Benutzer
      </label>
      <input
        id="user"
        name="user"
        required
        autoComplete="username"
        autoCapitalize="off"
        spellCheck={false}
        defaultValue="team"
        className="bg-paper -mt-1 h-14 rounded-md px-4 outline-none focus:shadow-[inset_0_0_0_1.5px_var(--color-gold)]"
      />
      <label className="text-muted mt-2 text-[0.8125rem]" htmlFor="password">
        Passwort
      </label>
      <div className="relative -mt-1">
        <input
          id="password"
          name="password"
          type={show ? "text" : "password"}
          required
          autoComplete="current-password"
          autoFocus
          className="bg-paper h-14 w-full rounded-md pr-24 pl-4 outline-none focus:shadow-[inset_0_0_0_1.5px_var(--color-gold)]"
          aria-invalid={state.status === "error"}
          aria-describedby={state.status === "error" ? "login-err" : undefined}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-pressed={show}
          className="text-muted hover:text-ink absolute top-1/2 right-2 -translate-y-1/2 rounded-lg px-3 py-2 text-[0.8125rem]"
        >
          {show ? "Verbergen" : "Anzeigen"}
        </button>
      </div>
      <button type="submit" className="btn btn-primary mt-3" disabled={pending} aria-busy={pending}>
        {pending ? "Wird geprüft …" : "Anmelden"}
      </button>
      {state.status === "error" && (
        <p id="login-err" role="alert" className="rounded-md bg-[#fbf1ef] px-4 py-3 text-[0.875rem] text-[#a3392c]">
          {state.message}
        </p>
      )}
    </form>
  );
}

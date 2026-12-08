"use client";

import { forwardRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { EASE } from "@/components/motion";

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  name: string;
  label: string;
  value: string;
  onValue: (v: string) => void;
  error?: string;
  valid?: boolean;
  hint?: string;
  /** Eigene ID, wenn dasselbe Feld (z. B. "email") mehrfach auf der Seite vorkommt */
  fieldId?: string;
};

/**
 * Eingabefeld mit schwebendem Label, Inline-Fehler und Bestätigungs-Häkchen.
 * 56 px hoch: bequem für den Daumen, 16 px Schrift: kein Auto-Zoom auf iOS.
 */
export const Field = forwardRef<HTMLInputElement, Props>(function Field(
  { name, label, value, onValue, error, valid, hint, fieldId, ...rest },
  ref,
) {
  const id = fieldId ?? `f-${name}`;
  const describedBy = [error ? `${id}-err` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;

  return (
    <div>
      <motion.div
        className="relative"
        animate={
          error
            ? {
                transform: [
                  "translateX(0px)",
                  "translateX(-6px)",
                  "translateX(6px)",
                  "translateX(-4px)",
                  "translateX(4px)",
                  "translateX(0px)",
                ],
              }
            : { transform: "translateX(0px)" }
        }
        transition={{ duration: 0.4 }}
      >
        <input
          ref={ref}
          id={id}
          name={name}
          value={value}
          onChange={(e) => onValue(e.target.value)}
          placeholder=" "
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`peer h-14 w-full rounded-md px-4 pt-4 pr-11 text-[1rem] transition-[box-shadow,background-color] duration-200 outline-none ${
            error
              ? "bg-[#fbf1ef] shadow-[inset_0_0_0_1.5px_#b4483a]"
              : "bg-cream focus:bg-paper hover:bg-sand/60 focus:shadow-[inset_0_0_0_1.5px_var(--color-gold)]"
          }`}
          {...rest}
        />
        <label
          htmlFor={id}
          className="text-muted pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[1rem] transition-all duration-200 ease-out peer-focus:top-2.5 peer-focus:translate-y-0 peer-focus:text-[0.75rem] peer-[:not(:placeholder-shown)]:top-2.5 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[0.75rem]"
        >
          {label}
        </label>

        <AnimatePresence>
          {valid && !error && (
            <motion.svg
              key="ok"
              viewBox="0 0 20 20"
              className="text-gold-deep pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2"
              initial={{ opacity: 0, transform: "scale(0.6)" }}
              animate={{ opacity: 1, transform: "scale(1)" }}
              exit={{ opacity: 0, transform: "scale(0.6)" }}
              transition={{ duration: 0.25, ease: EASE }}
              aria-hidden
            >
              <motion.path
                d="M5 10.5l3.2 3.2L15 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.3, ease: EASE }}
              />
            </motion.svg>
          )}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence initial={false}>
        {error ? (
          <motion.p
            key="err"
            id={`${id}-err`}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="overflow-hidden pl-4 text-[0.8125rem] text-[#a3392c]"
          >
            <span className="block pt-1.5">{error}</span>
          </motion.p>
        ) : hint ? (
          <p id={`${id}-hint`} className="text-muted pt-1.5 pl-4 text-[0.8125rem]">
            {hint}
          </p>
        ) : null}
      </AnimatePresence>
    </div>
  );
});

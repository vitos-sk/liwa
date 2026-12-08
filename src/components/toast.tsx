"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { EASE } from "./motion";

/**
 * Kleine Bestätigungen ("Nummer kopiert"). Ein globaler Speicher, eine Meldung zur Zeit.
 * Wird per aria-live angesagt, pausiert bei Hover/Fokus, schließt sich nach 4 s.
 */
type Toast = { id: number; title: string; detail?: string; action?: { label: string; href: string } };

let current: Toast | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function toast(t: Omit<Toast, "id">) {
  current = { ...t, id: Date.now() };
  emit();
}

function dismiss(id: number) {
  if (current?.id === id) {
    current = null;
    emit();
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function Toaster() {
  const t = useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
  const paused = useRef(false);

  useEffect(() => {
    if (!t) return;
    let left = 4000;
    const tick = setInterval(() => {
      if (!paused.current) left -= 100;
      if (left <= 0) dismiss(t.id);
    }, 100);
    return () => clearInterval(tick);
  }, [t]);

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] flex justify-center px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:bottom-6"
    >
      <AnimatePresence>
        {t && (
          <motion.div
            key={t.id}
            role="status"
            initial={{ opacity: 0, transform: "translate3d(0,24px,0) scale(0.96)" }}
            animate={{ opacity: 1, transform: "translate3d(0,0px,0) scale(1)" }}
            exit={{ opacity: 0, transform: "translate3d(0,12px,0) scale(0.98)", transition: { duration: 0.2 } }}
            transition={{ duration: 0.4, ease: EASE }}
            onPointerEnter={() => (paused.current = true)}
            onPointerLeave={() => (paused.current = false)}
            onFocus={() => (paused.current = true)}
            onBlur={() => (paused.current = false)}
            className="bg-espresso text-paper pointer-events-auto mb-20 flex w-full max-w-[24rem] items-center gap-3 rounded-lg py-3 pr-2 pl-4 shadow-[0_24px_60px_-20px_rgba(28,23,20,0.6)] lg:mb-0"
          >
            <span className="bg-gold/20 text-gold-light flex size-8 shrink-0 items-center justify-center rounded-full">
              <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
                <motion.path
                  d="M3.5 8.5l3 3 6-7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.35, delay: 0.15, ease: EASE }}
                />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.9375rem] font-medium">{t.title}</span>
              {t.detail && <span className="text-paper/60 block truncate text-[0.8125rem]">{t.detail}</span>}
            </span>
            {t.action && (
              <a
                href={t.action.href}
                className="bg-paper text-ink hover:bg-blush shrink-0 rounded-md px-4 py-2 text-[0.875rem] font-medium transition-colors"
              >
                {t.action.label}
              </a>
            )}
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Meldung schließen"
              className="text-paper/50 hover:text-paper flex size-9 shrink-0 items-center justify-center rounded-md transition-colors"
            >
              <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

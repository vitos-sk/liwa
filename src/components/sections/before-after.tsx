"use client";

import { useRef } from "react";
import { animate, motion, useInView, useMotionValue, useMotionValueEvent, useTransform } from "motion/react";
import { useEffect } from "react";
import { Photo } from "@/components/photo";

/**
 * Vorher/Nachher-Vergleich. Beim ersten Sichtbarwerden schwingt der Regler einmal kurz:
 * so versteht man ohne Erklärung, dass man ihn ziehen kann.
 */
export function BeforeAfter() {
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pos = useMotionValue(50);
  const clip = useTransform(pos, (p) => `inset(0 0 0 ${p}%)`);
  const left = useTransform(pos, (p) => `${p}%`);
  const inView = useInView(ref, { once: true, amount: 0.6 });

  useMotionValueEvent(pos, "change", (p) => {
    if (inputRef.current) inputRef.current.value = String(Math.round(p));
  });

  useEffect(() => {
    if (!inView) return;
    const controls = animate(pos, [50, 32, 66, 50], { duration: 2.2, ease: "easeInOut", delay: 0.3 });
    return () => controls.stop();
  }, [inView, pos]);

  return (
    <div
      ref={ref}
      className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] select-none sm:aspect-[16/9]"
    >
      <Photo alt="Vorher" tone={2} className="absolute inset-0" />
      <motion.div className="absolute inset-0" style={{ clipPath: clip }}>
        <Photo alt="Nachher" tone={3} className="absolute inset-0 [&>span]:right-4 [&>span]:left-auto" />
      </motion.div>

      <input
        ref={inputRef}
        type="range"
        min={0}
        max={100}
        defaultValue={50}
        onChange={(e) => pos.set(Number(e.target.value))}
        onPointerDown={() => pos.stop()}
        aria-label="Vorher und Nachher vergleichen"
        className="peer absolute inset-0 z-10 size-full cursor-ew-resize appearance-none opacity-0"
      />

      <motion.div
        className="bg-paper pointer-events-none absolute inset-y-0 w-px peer-focus-visible:[&>span]:outline peer-focus-visible:[&>span]:outline-2 peer-focus-visible:[&>span]:outline-offset-4 peer-focus-visible:[&>span]:outline-[var(--color-gold-deep)]"
        style={{ left }}
      >
        <span className="bg-paper text-ink absolute top-1/2 left-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full shadow-[0_8px_24px_-8px_rgba(42,34,28,0.4)]">
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
            <path
              d="M9 7l-5 5 5 5M15 7l5 5-5 5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </motion.div>
    </div>
  );
}

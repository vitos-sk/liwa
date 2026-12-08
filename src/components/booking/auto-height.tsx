"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Höhe folgt dem Inhalt weich (Schrittwechsel, Fehlermeldungen). CSS-Transition statt JavaScript-Animation:
 * der Browser interpoliert selbst, kein Rechnen pro Frame im Skript.
 * Negativer Rand + Innenabstand geben Fokus-Ringen Platz, obwohl überlaufender Inhalt abgeschnitten wird.
 */
export function AutoHeight({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    let first = true;
    const ro = new ResizeObserver(([entry]) => {
      setHeight(Math.round(entry.borderBoxSize[0]?.blockSize ?? el.offsetHeight));
      // erst ab der zweiten Messung animieren (kein Aufziehen beim Laden)
      if (first) {
        first = false;
        requestAnimationFrame(() => setAnimate(true));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      className={`auto-height -m-2 overflow-hidden motion-safe:transition-[height] motion-safe:duration-[400ms] motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
      style={{ height: height === null ? "auto" : height, transitionDuration: animate ? undefined : "0s" }}
    >
      <div ref={inner} className="p-2">
        {children}
      </div>
    </div>
  );
}

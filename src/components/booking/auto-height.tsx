"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { EASE } from "@/components/motion";

/**
 * Animiert die Höhe weich mit, wenn sich der Inhalt ändert (Schrittwechsel, Fehlermeldungen).
 * Negativer Rand + Innenabstand geben Fokus-Ringen Platz, obwohl überlaufender Inhalt abgeschnitten wird.
 */
export function AutoHeight({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");

  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setHeight(entry.borderBoxSize[0]?.blockSize ?? el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <motion.div
      initial={false}
      animate={{ height }}
      transition={{ duration: 0.45, ease: EASE }}
      className={`-m-2 overflow-hidden ${className}`}
    >
      <div ref={inner} className="p-2">
        {children}
      </div>
    </motion.div>
  );
}

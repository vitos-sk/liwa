"use client";

import { MotionConfig } from "motion/react";
import { useMedia } from "@/lib/use-media";

/** Eine Kurve, eine Dauer-Skala für die ganze Seite: ruhig, nie verspielt. */
export const EASE = [0.22, 1, 0.36, 1] as const;
export const DURATION = { fast: 0.2, base: 0.45, slow: 0.8 } as const;

/**
 * Respektiert "Bewegung reduzieren". Auf Touch-Geräten (Handy, Tablet) springen alle motion-Animationen
 * sofort ans Ziel: die App fühlt sich dort klar und direkt an, nichts zieht nach oder ruckelt.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const touch = useMedia("(pointer: coarse)");
  return (
    <MotionConfig reducedMotion="user" skipAnimations={touch} transition={{ duration: DURATION.base, ease: EASE }}>
      {children}
    </MotionConfig>
  );
}

type RevealProps = React.HTMLAttributes<HTMLDivElement> & { delay?: number; y?: number };

/**
 * Blendet Inhalte einmalig beim Hineinscrollen ein. Reines CSS (transform/opacity),
 * ausgelöst von einem winzigen Observer ohne React: flüssig auch beim schnellen Scrollen.
 */
export function Reveal({ delay = 0, y = 24, className = "", style, children, ...rest }: RevealProps) {
  return (
    <div
      className={`reveal ${className}`}
      style={{ "--d": `${delay}s`, "--rise": `${y}px`, ...style } as React.CSSProperties}
      {...rest}
    >
      {children}
    </div>
  );
}

/** Zeile, die aus einer Maske nach oben gleitet (für große Überschriften). Reines CSS. */
export function MaskLine({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <span className="block overflow-hidden pb-[0.08em]">
      <span className="anim-mask block" style={{ "--d": `${delay}s` } as React.CSSProperties}>
        {children}
      </span>
    </span>
  );
}

/** CSS-Variable für Verzögerungen, typisiert */
export const delay = (s: number) => ({ "--d": `${s}s` }) as React.CSSProperties;

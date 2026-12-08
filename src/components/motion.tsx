"use client";

import { MotionConfig, motion, type HTMLMotionProps } from "motion/react";

/** Eine Kurve, eine Dauer-Skala für die ganze Seite: ruhig, nie verspielt. */
export const EASE = [0.22, 1, 0.36, 1] as const;
export const DURATION = { fast: 0.2, base: 0.45, slow: 0.8 } as const;

/** Respektiert "Bewegung reduzieren" im Betriebssystem. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: DURATION.base, ease: EASE }}>
      {children}
    </MotionConfig>
  );
}

type RevealProps = HTMLMotionProps<"div"> & { delay?: number; y?: number };

/** Blendet Inhalte einmalig beim Hineinscrollen ein. */
export function Reveal({ delay = 0, y = 24, children, ...rest }: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: DURATION.slow, ease: EASE, delay }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Zeile, die aus einer Maske nach oben gleitet (für große Überschriften). */
export function MaskLine({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <span className="block overflow-hidden pb-[0.08em]">
      <motion.span
        className="block"
        initial={{ y: "105%" }}
        animate={{ y: 0 }}
        transition={{ duration: 1, ease: EASE, delay }}
      >
        {children}
      </motion.span>
    </span>
  );
}

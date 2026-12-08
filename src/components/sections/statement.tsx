"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";

const TEXT =
  "Wir nehmen uns Zeit für Sie. Ein Schnitt, der zu Ihnen passt, Farbe, die strahlt, und ein Team, bei dem sich die ganze Familie wohlfühlt.";

/** Text, der sich beim Scrollen Wort für Wort einfärbt. */
export function Statement() {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = TEXT.split(" ");

  return (
    <section className="py-24 sm:py-40" aria-label="Über LIWA">
      <div className="container-page max-w-[60rem]">
        <p ref={ref} className="font-serif text-[clamp(1.875rem,1.2rem+2.6vw,3.25rem)] leading-[1.18] font-medium">
          {words.map((w, i) => (
            <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
              {w}
            </Word>
          ))}
        </p>
      </div>
    </section>
  );
}

function Word({
  children,
  progress,
  range,
}: {
  children: string;
  progress: MotionValue<number>;
  range: [number, number];
}) {
  const opacity = useTransform(progress, range, [0.15, 1]);
  return (
    <>
      <motion.span style={{ opacity }}>{children}</motion.span>{" "}
    </>
  );
}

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
    <section className="py-14 sm:py-24 lg:py-32" aria-label="Über LIWA">
      <div className="container-page max-w-[60rem]">
        <p ref={ref} className="font-serif text-[clamp(1.875rem,1.2rem+2.6vw,3.25rem)] leading-[1.18] font-medium">
          {words.map((w, i) => (
            <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
              {w}
            </Word>
          ))}
        </p>
        <motion.p
          className="font-script text-gold-deep mt-6 text-[clamp(2rem,1.6rem+1.5vw,2.75rem)] leading-none sm:mt-8"
          initial={{ opacity: 0, x: -12 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "0px 0px -15% 0px" }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        >
          Ihr Liwa-Team
        </motion.p>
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

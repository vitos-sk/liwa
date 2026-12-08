"use client";

import { useRef } from "react";
import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";

const WORDS = ["Balayage", "Damen", "Braut", "Kosmetik", "Kinder", "Herren", "Barber"];

const wrap = (min: number, max: number, v: number) => {
  const r = max - min;
  return ((((v - min) % r) + r) % r) + min;
};

/**
 * Die Leistungen als ruhig laufende Typo-Zeile. Beim Scrollen zieht sie an
 * (Geschwindigkeit folgt der Scrollgeschwindigkeit), danach beruhigt sie sich wieder.
 */
export function KineticLine() {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 300 });
  const boost = useTransform(velocity, [-1500, 0, 1500], [-4, 0, 4], { clamp: false });
  const direction = useRef(1);
  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`);
  const ref = useRef<HTMLElement>(null);
  const visible = useInView(ref, { margin: "100px 0px" });

  useAnimationFrame((_, delta) => {
    if (reduce || !visible) return; // außerhalb des Bildes: keine Arbeit
    const b = boost.get();
    if (b < 0) direction.current = -1;
    else if (b > 0) direction.current = 1;
    const speed = 1.6 * direction.current * (1 + Math.abs(b));
    baseX.set(baseX.get() - (speed * delta) / 1000);
  });

  const row = (
    <>
      {WORDS.map((w, i) => (
        <span key={w} className="flex items-center gap-[0.35em] pr-[0.35em]">
          <span className={i % 2 ? "text-rose italic" : ""}>{w}</span>
          <span className="bg-gold inline-block size-[0.12em] rounded-full" aria-hidden />
        </span>
      ))}
    </>
  );

  return (
    <section ref={ref} aria-label="Leistungen im Überblick" className="overflow-hidden py-8 sm:py-16">
      <p className="sr-only">{WORDS.join(", ")}</p>
      <motion.div
        aria-hidden
        style={{ x, willChange: "transform" }}
        className="flex w-max font-serif text-[clamp(4rem,2rem+9vw,10rem)] leading-none tracking-[-0.02em] whitespace-nowrap"
      >
        {row}
        {row}
      </motion.div>
    </section>
  );
}

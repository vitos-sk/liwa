"use client";

import { motion } from "motion/react";
import { BookingWidget } from "@/components/booking/booking-widget";
import { EASE, MaskLine } from "@/components/motion";
import { SALON } from "@/lib/site";

export function Hero() {
  return (
    <section className="relative pt-12 pb-16 sm:pt-20 lg:pt-24 lg:pb-24">
      <div className="container-page grid items-center gap-14 lg:grid-cols-[1fr_minmax(0,25rem)] lg:gap-20">
        <div className="relative">
          <GoldRing />

          <motion.a
            href={SALON.mapsUrl}
            target="_blank"
            rel="noopener"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="text-muted hover:text-ink relative inline-flex items-center gap-2 text-[0.875rem] transition-colors"
          >
            <span className="text-gold tracking-[0.15em]" aria-hidden>
              ★★★★★
            </span>
            {SALON.rating.value.toLocaleString("de-DE")} · {SALON.rating.count} Google-Bewertungen
          </motion.a>

          <h1 className="text-display relative mt-8">
            <MaskLine delay={0.15}>Eleganz.</MaskLine>
            <MaskLine delay={0.25}>Stil.</MaskLine>
            <MaskLine delay={0.35}>
              <em className="pr-[0.08em]">Perfektion.</em>
            </MaskLine>
          </h1>

          <motion.div
            className="relative mt-10 flex flex-wrap items-baseline gap-x-6 gap-y-2"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.7 }}
          >
            <p className="text-lead">Friseur &amp; Kosmetik in {SALON.district}</p>
            <a
              href={SALON.phoneHref}
              className="text-muted decoration-gold/40 hover:text-ink hover:decoration-gold text-[0.9375rem] underline underline-offset-4 transition-colors"
            >
              {SALON.phone}
            </a>
          </motion.div>
        </div>

        <motion.div
          id="termin"
          className="scroll-mt-24"
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE, delay: 0.45 }}
        >
          <BookingWidget />
        </motion.div>
      </div>
    </section>
  );
}

/** Feiner Goldring: Zitat des runden Medaillons aus dem LIWA-Logo, zeichnet sich einmal beim Laden. */
function GoldRing() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 600 600"
      className="pointer-events-none absolute top-1/2 left-[38%] w-[min(42rem,130vw)] -translate-x-1/2 -translate-y-1/2 overflow-visible"
    >
      <motion.circle
        cx="300"
        cy="300"
        r="290"
        fill="none"
        stroke="var(--color-gold)"
        strokeWidth="1"
        strokeOpacity="0.55"
        initial={{ pathLength: 0, rotate: -90 }}
        animate={{ pathLength: 1, rotate: -90 }}
        transition={{ duration: 2.4, ease: EASE, delay: 0.3 }}
        style={{ transformOrigin: "center" }}
      />
      <motion.circle
        cx="300"
        cy="300"
        r="272"
        fill="none"
        stroke="var(--color-gold)"
        strokeWidth="0.5"
        strokeOpacity="0.35"
        initial={{ pathLength: 0, rotate: 90 }}
        animate={{ pathLength: 1, rotate: 90 }}
        transition={{ duration: 2.8, ease: EASE, delay: 0.6 }}
        style={{ transformOrigin: "center" }}
      />
    </svg>
  );
}

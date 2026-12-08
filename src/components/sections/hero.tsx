"use client";

import { AnimatePresence, motion } from "motion/react";
import { BookingWidget, type BookingServices } from "@/components/booking/booking-widget";
import { requestBooking } from "@/components/booking/events";
import { EASE, MaskLine } from "@/components/motion";
import { PhoneLink } from "@/components/phone-link";
import { SALON } from "@/lib/site";
import { nextFreeLabel, useNextFree } from "@/lib/use-next-free";

export function Hero({ services }: { services: BookingServices }) {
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
            <PhoneLink className="text-muted decoration-gold/40 hover:text-ink hover:decoration-gold text-[0.9375rem] underline underline-offset-4 transition-colors" />
          </motion.div>

          <NextFreePill />
        </div>

        <motion.div
          id="termin"
          className="min-w-0 scroll-mt-24"
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE, delay: 0.45 }}
        >
          <BookingWidget services={services} />
        </motion.div>
      </div>
    </section>
  );
}

/** "● Heute noch frei · 15:30": live, ein Tipp öffnet die Buchung. */
function NextFreePill() {
  const next = useNextFree();
  return (
    <div className="relative mt-8 h-11 lg:hidden">
      <AnimatePresence>
        {next && (
          <motion.button
            type="button"
            onClick={() => requestBooking()}
            initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.9 }}
            className="group bg-paper/80 border-line/70 hover:border-gold/60 inline-flex h-11 items-center gap-3 rounded-full border pr-2 pl-4 text-[0.9375rem] shadow-[0_8px_24px_-16px_rgba(42,34,28,0.35)] backdrop-blur transition-colors"
          >
            <span className="relative flex size-2" aria-hidden>
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/60 motion-reduce:hidden" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-600" />
            </span>
            <span>
              {nextFreeLabel(next).lead} <strong className="font-semibold tabular-nums">{next.time}</strong>
            </span>
            <span className="bg-ink text-paper flex size-7 items-center justify-center rounded-full transition-transform duration-300 group-hover:translate-x-0.5">
              <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
                <path
                  d="M6 3.5L10.5 8 6 12.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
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

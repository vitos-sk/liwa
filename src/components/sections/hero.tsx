"use client";

import Image from "next/image";
import { BookingWidget, type BookingServices } from "@/components/booking/booking-widget";
import { requestBooking } from "@/components/booking/events";
import { MaskLine, delay } from "@/components/motion";
import { PhoneLink } from "@/components/phone-link";
import { SALON } from "@/lib/site";
import { nextFreeLabel, useNextFree } from "@/lib/use-next-free";

export function Hero({ services }: { services: BookingServices }) {
  return (
    <section className="relative overflow-x-clip pt-6 pb-12 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-24">
      <div className="container-page grid items-center gap-10 sm:gap-12 lg:grid-cols-[1fr_minmax(0,26rem)] lg:gap-16 xl:gap-24">
        <div className="relative">
          <GoldRing />

          <a
            href={SALON.mapsUrl}
            target="_blank"
            rel="noopener"
            style={delay(0.1)}
            className="anim-fade tap text-muted hover:text-ink relative gap-2 text-[0.875rem] transition-colors"
          >
            <span className="text-gold tracking-[0.15em]" aria-hidden>
              ★★★★★
            </span>
            {SALON.rating.value.toLocaleString("de-DE")} · {SALON.rating.count} Google-Bewertungen
          </a>

          <h1 className="text-display relative mt-6 sm:mt-8">
            <MaskLine delay={0.15}>Eleganz.</MaskLine>
            <MaskLine delay={0.25}>Stil.</MaskLine>
            <MaskLine delay={0.35}>
              <em className="pr-[0.08em]">Perfektion.</em>
            </MaskLine>
          </h1>

          <div
            className="anim-rise relative mt-8 flex flex-wrap items-baseline gap-x-6 gap-y-1 sm:mt-10"
            style={{ ...delay(0.6), "--rise": "12px" } as React.CSSProperties}
          >
            <p className="text-lead">Friseur &amp; Kosmetik in {SALON.district}</p>
            <PhoneLink className="tap text-muted decoration-gold/40 hover:text-ink hover:decoration-gold text-[0.9375rem] underline underline-offset-4 transition-colors" />
          </div>

          <NextFreePill />
        </div>

        {/* Bogen mit Porträt, darüber schwebt die Termin-Karte */}
        <div className="relative min-w-0">
          <HeroArch />
          <div
            id="termin"
            className="anim-rise relative -mt-28 min-w-0 scroll-mt-24 sm:-mt-40 lg:-mt-44"
            style={{ ...delay(0.4), "--rise": "32px" } as React.CSSProperties}
          >
            <BookingWidget services={services} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Porträt im Bogen. Eine feine Goldlinie umrahmt es wie beim Medaillon im Logo. */
function HeroArch() {
  return (
    <div
      className="anim-rise relative mr-3 ml-auto w-[72%] max-w-[22rem] sm:w-[52%] lg:mr-3 lg:w-[84%]"
      style={delay(0.15)}
    >
      <span aria-hidden className="arch border-gold/45 absolute -inset-2.5 border sm:-inset-3" />
      <div className="arch bg-blush relative aspect-[4/5] overflow-hidden">
        <div className="absolute inset-0 motion-safe:animate-[settle_2.2s_cubic-bezier(0.22,1,0.36,1)_0.15s_both]">
          <Image
            src="/photos/pflege.jpg"
            alt="Frau mit langen, glänzenden Haaren"
            fill
            priority
            sizes="(min-width: 1024px) 22rem, 70vw"
            className="object-cover object-[42%_30%] saturate-[.9] sepia-[.08]"
          />
        </div>
        <span aria-hidden className="from-blush/40 absolute inset-0 bg-gradient-to-t to-transparent" />
      </div>
    </div>
  );
}

/** "● Heute noch frei · 15:30": live, ein Tipp öffnet die Buchung. */
function NextFreePill() {
  const next = useNextFree();
  return (
    <div className="relative mt-8 h-11 lg:hidden">
      {next && (
        <button
          type="button"
          onClick={() => requestBooking()}
          style={{ "--rise": "8px" } as React.CSSProperties}
          className="anim-rise group bg-paper border-line/70 hover:border-gold/60 inline-flex h-11 items-center gap-3 rounded-md border pr-2 pl-4 text-[0.9375rem] shadow-[0_8px_24px_-16px_rgba(42,34,28,0.35)] transition-colors"
        >
          <span className="relative flex size-2" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/60 motion-reduce:hidden" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-600" />
          </span>
          <span>
            {nextFreeLabel(next).lead} <strong className="font-semibold tabular-nums">{next.time}</strong>
          </span>
          <span className="bg-ink text-paper flex size-7 items-center justify-center rounded-md transition-transform duration-300 group-hover:translate-x-0.5">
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
        </button>
      )}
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
      {/* pathLength=1: Strichlänge normiert, Zeichnen per CSS (stroke-dashoffset), dreht sich nicht mit */}
      <circle
        cx="300"
        cy="300"
        r="290"
        fill="none"
        stroke="var(--color-gold)"
        strokeWidth="1"
        strokeOpacity="0.35"
        pathLength={1}
        strokeDasharray="1"
        transform="rotate(-90 300 300)"
        className="motion-safe:animate-[draw_2.4s_cubic-bezier(0.22,1,0.36,1)_0.3s_both]"
      />
      <circle
        cx="300"
        cy="300"
        r="272"
        fill="none"
        stroke="var(--color-gold)"
        strokeWidth="0.5"
        strokeOpacity="0.2"
        pathLength={1}
        strokeDasharray="1"
        transform="rotate(90 300 300)"
        className="motion-safe:animate-[draw_2.8s_cubic-bezier(0.22,1,0.36,1)_0.6s_both]"
      />
    </svg>
  );
}

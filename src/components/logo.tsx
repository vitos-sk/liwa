import { useId } from "react";

type Props = { className?: string };

/** Wortmarke: Schreibschrift nur hier, nirgends sonst. */
export function Logo({ className = "" }: Props) {
  return (
    <span className={`font-script text-gold-deep leading-none ${className}`} aria-label="LIWA">
      Liwa
    </span>
  );
}

/**
 * Rundes Zeichen nach dem LIWA-Medaillon: goldener Doppelring, Schreibschrift-L, Schere.
 * Ersetzbar durch das Original-PNG, sobald es vorliegt.
 */
export function LogoMark({ size = 40, className = "" }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const g = `gold-${id}`;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden>
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E3C796" />
          <stop offset="0.45" stopColor="#B8925A" />
          <stop offset="1" stopColor="#7E5C2E" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="23" fill="#FBF8F3" stroke={`url(#${g})`} strokeWidth="1.6" />
      <circle cx="24" cy="24" r="20" fill="none" stroke={`url(#${g})`} strokeWidth="0.5" />
      <text
        x="24.5"
        y="30"
        textAnchor="middle"
        fill={`url(#${g})`}
        style={{ fontFamily: "var(--font-great-vibes), cursive", fontSize: 25 }}
      >
        L
      </text>
      {/* Schere */}
      <g stroke={`url(#${g})`} strokeWidth="0.8" fill="none" strokeLinecap="round">
        <path d="M20.5 34.5l7 4M27.5 34.5l-7 4" />
        <circle cx="19.6" cy="39.2" r="1.1" />
        <circle cx="28.4" cy="39.2" r="1.1" />
      </g>
    </svg>
  );
}

/** Horizontales Logo für Navigation und schmale Flächen. */
export function LogoHorizontal({ className = "" }: Props) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`} aria-label="LIWA Friseur & Kosmetik">
      <LogoMark size={40} />
      <span className="flex flex-col" aria-hidden>
        <span className="font-script text-gold-deep text-[1.875rem] leading-[0.9]">Liwa</span>
        <span className="text-muted mt-0.5 text-[0.5625rem] font-medium tracking-[0.28em] uppercase max-[420px]:hidden">
          Friseur &amp; Kosmetik
        </span>
      </span>
    </span>
  );
}

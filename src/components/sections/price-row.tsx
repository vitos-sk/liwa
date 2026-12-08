"use client";

import { requestBooking } from "@/components/booking/events";
import { formatPrice, type Service } from "@/lib/services";
import { PhoneLink } from "@/components/phone-link";

const ROW = "group relative flex w-full items-baseline justify-between gap-6 py-4 text-left outline-none";

/** Eine Preiszeile. Buchbare Leistungen öffnen direkt das Widget mit dieser Leistung. */
export function PriceRow({ service: s }: { service: Service }) {
  const content = (
    <>
      <span className="ease-soft min-w-0 font-serif text-[1.75rem] leading-tight transition-transform duration-500 group-hover:translate-x-2 group-focus-visible:translate-x-2">
        {s.name}
      </span>
      <span className="flex shrink-0 items-baseline gap-3">
        <span className="text-rose hidden translate-x-2 text-[0.8125rem] opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 sm:inline">
          {s.bookable ? "Buchen →" : "Anfragen →"}
        </span>
        <span className="text-muted group-hover:text-ink tabular-nums transition-colors duration-300">
          {formatPrice(s)}
        </span>
      </span>
      <span aria-hidden className="bg-line absolute inset-x-0 bottom-0 h-px" />
      <span
        aria-hidden
        className="bg-gold ease-soft absolute bottom-0 left-0 h-px w-full origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100 group-focus-visible:scale-x-100"
      />
    </>
  );

  if (!s.bookable) {
    return (
      <PhoneLink className={ROW} aria-label={`${s.name}, ${formatPrice(s)}. Telefonnummer kopieren`}>
        {content}
      </PhoneLink>
    );
  }
  return (
    <button
      type="button"
      onClick={() => requestBooking(s.id)}
      className={ROW}
      aria-label={`${s.name}, ${formatPrice(s)}. Jetzt buchen`}
    >
      {content}
    </button>
  );
}

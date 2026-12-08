"use client";

import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import type { BookableDay } from "@/lib/slots";
import { WEEKDAYS_SHORT } from "@/lib/site";
import { formatLongDate } from "@/lib/time";

const monthFmt = new Intl.DateTimeFormat("de-DE", { month: "long", year: "numeric", timeZone: "UTC" });
const monthOf = (date: string) => {
  const [y, m] = date.split("-").map(Number);
  return monthFmt.format(new Date(Date.UTC(y, m - 1, 1)));
};

type Props = { days: BookableDay[]; value: string | null; onChange: (date: string) => void };

/**
 * Horizontale Tagesauswahl. Der gewählte Tag rollt automatisch in die Mitte,
 * auf dem Desktop blättern Pfeile, auf dem Handy wischt man.
 */
export function DateStrip({ days, value, onChange }: Props) {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scroller.current;
    const active = el?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!el || !active) return;
    el.scrollTo({ left: active.offsetLeft - el.clientWidth / 2 + active.clientWidth / 2, behavior: "smooth" });
  }, [value]);

  const page = (dir: 1 | -1) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.75, behavior: "smooth" });
  };

  // Pfeiltasten wie in einer echten Radiogruppe
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const open = days.filter((d) => d.open);
    const i = open.findIndex((d) => d.date === value);
    const next = open[Math.min(open.length - 1, Math.max(0, i + (e.key === "ArrowRight" ? 1 : -1)))];
    if (next) {
      onChange(next.date);
      requestAnimationFrame(() => scroller.current?.querySelector<HTMLElement>(`[data-date="${next.date}"]`)?.focus());
    }
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-muted text-[0.8125rem] capitalize">{value ? monthOf(value) : ""}</p>
        <div className="hidden gap-1 sm:flex">
          <Arrow dir={-1} onClick={() => page(-1)} />
          <Arrow dir={1} onClick={() => page(1)} />
        </div>
      </div>
      <div
        ref={scroller}
        role="radiogroup"
        aria-label="Datum"
        onKeyDown={onKeyDown}
        className="-mx-6 flex snap-x scroll-px-6 [scrollbar-width:none] gap-1 overflow-x-auto [mask-image:linear-gradient(90deg,transparent,#000_24px,#000_calc(100%-24px),transparent)] px-6 pb-1 sm:-mx-8 sm:scroll-px-8 sm:px-8 [&::-webkit-scrollbar]:hidden"
      >
        {days.map((d) => {
          const active = d.date === value;
          return (
            <button
              key={d.date}
              data-date={d.date}
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={active ? 0 : -1}
              aria-label={d.open ? formatLongDate(d.date) : `${formatLongDate(d.date)}, geschlossen`}
              disabled={!d.open}
              onClick={() => onChange(d.date)}
              className="group disabled:text-muted/35 relative flex w-[3.25rem] shrink-0 snap-start flex-col items-center rounded-2xl py-2.5 transition-colors disabled:cursor-not-allowed"
            >
              {active ? (
                <motion.span
                  layoutId="date-pill"
                  className="bg-ink absolute inset-0 rounded-2xl"
                  transition={{ type: "spring", stiffness: 500, damping: 40 }}
                />
              ) : (
                <span className="group-enabled:group-hover:bg-cream absolute inset-0 rounded-2xl transition-colors" />
              )}
              <span className={`relative text-[0.75rem] ${active ? "text-paper/70" : "text-muted"}`}>
                {WEEKDAYS_SHORT[d.weekday]}
              </span>
              <span className={`relative font-serif text-[1.5rem] leading-tight ${active ? "text-paper" : ""}`}>
                {Number(d.date.slice(8))}
              </span>
              {!d.open && <span className="bg-muted/40 absolute bottom-2 h-px w-3" aria-hidden />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Arrow({ dir, onClick }: { dir: 1 | -1; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir === 1 ? "Spätere Tage" : "Frühere Tage"}
      className="text-muted hover:bg-cream hover:text-ink flex size-8 items-center justify-center rounded-full transition-colors"
    >
      <svg viewBox="0 0 16 16" className={`size-4 ${dir === -1 ? "rotate-180" : ""}`} aria-hidden>
        <path
          d="M6 3l5 5-5 5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

"use client";

import { openState } from "@/lib/slots";
import { WEEKDAYS } from "@/lib/site";
import { useNow } from "@/lib/use-now";

/** "Jetzt geöffnet · bis 18:00" bzw. "Geschlossen · öffnet Mo 09:00" */
export function OpenStatus({ plain = false }: { plain?: boolean }) {
  const now = useNow();
  if (!now) return <span className="inline-block h-7" aria-hidden />;

  const s = openState(now);
  const label = s.open
    ? `Geöffnet · bis ${s.until}`
    : s.nextDayOffset === 0
      ? `Öffnet heute ${s.opens}`
      : s.nextDayOffset === 1
        ? `Öffnet morgen ${s.opens}`
        : `Öffnet ${WEEKDAYS[s.nextWeekday]} ${s.opens}`;

  return (
    <span
      className={`text-ink inline-flex h-7 items-center gap-2 rounded-full text-[0.8125rem] font-medium ${plain ? "" : "bg-cream px-3"}`}
    >
      <span className="relative flex size-2">
        {s.open && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/60 motion-reduce:hidden" />
        )}
        <span className={`relative inline-flex size-2 rounded-full ${s.open ? "bg-emerald-600" : "bg-muted/50"}`} />
      </span>
      {label}
    </span>
  );
}

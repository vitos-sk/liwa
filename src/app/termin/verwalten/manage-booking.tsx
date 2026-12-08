"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { AutoHeight } from "@/components/booking/auto-height";
import { CalendarIcon, Spinner, TimeGrid } from "@/components/booking/booking-widget";
import { DateStrip } from "@/components/booking/date-strip";
import { downloadIcs } from "@/components/booking/ics";
import { EASE } from "@/components/motion";
import { PhoneLink } from "@/components/phone-link";
import { upcomingDays, type BookableDay } from "@/lib/slots";
import { SALON } from "@/lib/site";
import { formatLongDate, formatShortDate, fromMinutes, toMinutes } from "@/lib/time";
import { cancelAction, rescheduleAction, type ManageState } from "./actions";

export type ManagedView = {
  token: string;
  serviceId: string;
  serviceName: string;
  durationMin: number;
  date: string;
  time: string;
  name: string;
  status: "active" | "cancelled";
  past: boolean;
  reschedulable: boolean;
  demo: boolean;
};

type Mode = "view" | "move" | "cancel";
type Slots = { status: "idle" | "loading" | "error" } | { status: "ready"; list: string[] };

const endTime = (t: string, min: number) => fromMinutes(toMinutes(t) + min);

const PANEL = {
  initial: { opacity: 0, transform: "translate3d(0,10px,0)" },
  animate: { opacity: 1, transform: "translate3d(0,0px,0)", transition: { duration: 0.4, ease: EASE } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
};

/**
 * Termin per Link aus der E-Mail verschieben oder stornieren. Kein Login, kein Anruf nötig.
 */
export function ManageBooking({ view }: { view: ManagedView }) {
  const [mode, setMode] = useState<Mode>("view");
  const [days, setDays] = useState<BookableDay[]>([]);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slots>({ status: "idle" });
  const latest = useRef("");

  const [moveState, moveAction, moving] = useActionState<ManageState, FormData>(rescheduleAction, { status: "idle" });
  const [cancelState, doCancel, cancelling] = useActionState<ManageState, FormData>(cancelAction, { status: "idle" });

  async function load(d: string, list: BookableDay[], advance = 0): Promise<void> {
    latest.current = d;
    setDate(d);
    setTime(null);
    setSlots({ status: "loading" });
    try {
      const res = await fetch(
        `/api/availability?service=${encodeURIComponent(view.serviceId)}&date=${d}&t=${encodeURIComponent(view.token)}`,
      );
      if (!res.ok) throw new Error();
      const list2 = ((await res.json()) as { slots: string[] }).slots.filter(
        (t) => !(d === view.date && t === view.time),
      );
      if (latest.current !== d) return;
      if (!list2.length && advance > 0) {
        const next = list.find((x) => x.open && x.date > d);
        if (next) return load(next.date, list, advance - 1);
      }
      setSlots({ status: "ready", list: list2 });
    } catch {
      if (latest.current === d) setSlots({ status: "error" });
    }
  }

  function startMove() {
    const list = upcomingDays(new Date());
    setDays(list);
    setMode("move");
    const first = list.find((x) => x.open && x.date >= view.date) ?? list.find((x) => x.open);
    if (first) void load(first.date, list, 5);
  }

  function confirmMove() {
    if (!date || !time) return;
    const fd = new FormData();
    fd.set("token", view.token);
    fd.set("serviceId", view.serviceId);
    fd.set("date", date);
    fd.set("time", time);
    startTransition(() => moveAction(fd));
  }

  // ───────── Ergebnis-Zustände ─────────
  if (moveState.status === "rescheduled") {
    return (
      <Result
        title="Verschoben."
        text={`Ihr neuer Termin: ${formatLongDate(moveState.date)}, ${moveState.time} Uhr.`}
        demo={view.demo}
      >
        <div className="bg-paper rounded-lg px-5 py-4">
          <p className="font-medium">{view.serviceName}</p>
          <p className="text-muted tabular-nums">
            {formatLongDate(moveState.date)} · {moveState.time} – {endTime(moveState.time, view.durationMin)} Uhr
          </p>
        </div>
        <button
          type="button"
          className="btn btn-ghost w-full"
          onClick={() =>
            downloadIcs({
              date: moveState.date,
              time: moveState.time,
              durationMin: view.durationMin,
              serviceName: view.serviceName,
            })
          }
        >
          <CalendarIcon /> Neuen Termin in den Kalender
        </button>
      </Result>
    );
  }

  if (cancelState.status === "cancelled") {
    return (
      <Result
        title="Storniert."
        text="Danke, dass Sie Bescheid gegeben haben. So kann jemand anderes den Platz nutzen."
        demo={view.demo}
      >
        <Link href="/#termin" className="btn btn-primary w-full no-underline!">
          Neuen Termin buchen
        </Link>
      </Result>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Aktueller Termin */}
      <div className="bg-paper relative overflow-hidden rounded-[var(--radius-card)] p-6 sm:p-8">
        <p className="text-muted text-[0.8125rem]">{view.name ? `Termin für ${view.name}` : "Ihr Termin"}</p>
        <p className="mt-2 font-serif text-[2rem] leading-tight">{view.serviceName}</p>
        <p className="mt-1 text-[1.0625rem] tabular-nums">
          <span className={mode === "move" && time ? "text-muted line-through decoration-1" : ""}>
            {formatLongDate(view.date)} · {view.time} – {endTime(view.time, view.durationMin)} Uhr
          </span>
        </p>
        <AnimatePresence>
          {mode === "move" && date && time && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="text-gold-deep text-[1.0625rem] font-medium tabular-nums"
            >
              → {formatLongDate(date)} · {time} – {endTime(time, view.durationMin)} Uhr
            </motion.p>
          )}
        </AnimatePresence>
        <p className="text-muted mt-4 text-[0.875rem]">
          {SALON.street}, {SALON.district} ·{" "}
          <a href={SALON.mapsUrl} target="_blank" rel="noopener">
            Route
          </a>
        </p>
      </div>

      <AutoHeight>
        <AnimatePresence mode="wait" initial={false}>
          {mode === "view" && (
            <motion.div key="view" {...PANEL} className="grid gap-3 sm:grid-cols-2">
              {view.reschedulable && (
                <button type="button" onClick={startMove} className="btn btn-primary w-full">
                  Termin verschieben
                </button>
              )}
              <button type="button" onClick={() => setMode("cancel")} className="btn btn-ghost w-full">
                Stornieren
              </button>
              <button
                type="button"
                onClick={() => downloadIcs(view)}
                className="text-muted hover:text-ink py-2 text-[0.875rem] underline underline-offset-4 sm:col-span-2"
              >
                In den Kalender eintragen
              </button>
            </motion.div>
          )}

          {mode === "move" && (
            <motion.section
              key="move"
              {...PANEL}
              aria-labelledby="move-title"
              className="bg-paper rounded-[var(--radius-card)] p-6 sm:p-8"
            >
              <div className="flex items-center justify-between gap-4">
                <h2 id="move-title" className="font-serif text-[1.5rem] leading-tight">
                  Neue Zeit wählen
                </h2>
                <button
                  type="button"
                  onClick={() => setMode("view")}
                  className="text-muted hover:text-ink py-2 text-[0.875rem] underline underline-offset-4"
                >
                  Abbrechen
                </button>
              </div>
              <div className="mt-5">
                <DateStrip days={days} value={date} onChange={(d) => load(d, days)} />
              </div>
              <div className="mt-5 min-h-[8rem]" aria-live="polite" aria-busy={slots.status === "loading"}>
                {slots.status === "loading" && (
                  <div className="grid grid-cols-4 gap-2">
                    {Array.from({ length: 8 }, (_, i) => (
                      <span key={i} className="bg-cream h-11 animate-pulse rounded-md" />
                    ))}
                  </div>
                )}
                {slots.status === "error" && <p className="text-muted">Freie Zeiten konnten nicht geladen werden.</p>}
                {slots.status === "ready" && slots.list.length === 0 && (
                  <p className="bg-cream text-muted rounded-lg px-5 py-4">An diesem Tag ist leider alles vergeben.</p>
                )}
                {slots.status === "ready" && slots.list.length > 0 && (
                  <TimeGrid slots={slots.list} value={time} onPick={setTime} />
                )}
              </div>

              {moveState.status === "error" && (
                <p role="alert" className="mt-4 rounded-md bg-[#fbf1ef] px-4 py-3 text-[0.875rem] text-[#a3392c]">
                  {moveState.message}
                </p>
              )}

              <button
                type="button"
                onClick={confirmMove}
                disabled={!date || !time || moving}
                aria-busy={moving}
                className="btn btn-primary mt-6 w-full"
              >
                {moving ? (
                  <>
                    <Spinner /> Wird verschoben …
                  </>
                ) : date && time ? (
                  <>
                    Auf {formatShortDate(date)}, {time} Uhr verschieben
                  </>
                ) : (
                  "Uhrzeit wählen"
                )}
              </button>
            </motion.section>
          )}

          {mode === "cancel" && (
            <motion.form
              key="cancel"
              {...PANEL}
              action={doCancel}
              className="bg-paper rounded-[var(--radius-card)] p-6 sm:p-8"
            >
              <input type="hidden" name="token" value={view.token} />
              <h2 className="font-serif text-[1.5rem] leading-tight">Termin wirklich stornieren?</h2>
              <p className="text-muted mt-2">
                {view.reschedulable ? "Lieber eine andere Zeit? Verschieben geht genauso schnell." : ""}
              </p>
              {cancelState.status === "error" && (
                <p role="alert" className="mt-4 rounded-md bg-[#fbf1ef] px-4 py-3 text-[0.875rem] text-[#a3392c]">
                  {cancelState.message} <PhoneLink className="font-medium underline" />
                </p>
              )}
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <button
                  type="submit"
                  className="btn w-full bg-[#a3392c] text-white hover:bg-[#8a2f24]"
                  disabled={cancelling}
                  aria-busy={cancelling}
                >
                  {cancelling ? (
                    <>
                      <Spinner /> Wird storniert …
                    </>
                  ) : (
                    "Ja, stornieren"
                  )}
                </button>
                {view.reschedulable ? (
                  <button type="button" onClick={startMove} className="btn btn-ghost w-full">
                    Lieber verschieben
                  </button>
                ) : (
                  <button type="button" onClick={() => setMode("view")} className="btn btn-ghost w-full">
                    Zurück
                  </button>
                )}
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </AutoHeight>

      <p className="text-muted text-[0.875rem]">
        Fragen? <PhoneLink />
      </p>
    </div>
  );
}

function Result({
  title,
  text,
  demo,
  children,
}: {
  title: string;
  text: string;
  demo: boolean;
  children: React.ReactNode;
}) {
  return (
    <motion.div {...PANEL} role="status" className="flex flex-col gap-4">
      <svg viewBox="0 0 56 56" className="size-14" aria-hidden>
        <motion.circle
          cx="28"
          cy="28"
          r="27"
          fill="none"
          stroke="#B8925A"
          strokeWidth="1.25"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.8, ease: EASE }}
        />
        <motion.path
          d="M18 29l7 7 13-15"
          fill="none"
          stroke="#8E6A3A"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45, delay: 0.5, ease: EASE }}
        />
      </svg>
      <p className="font-serif text-[2.25rem] leading-none">{title}</p>
      <p className="text-muted">{text}</p>
      {children}
      {demo && <p className="text-muted/80 text-[0.75rem]">Design-Entwurf: Es wurde nichts gespeichert.</p>}
    </motion.div>
  );
}

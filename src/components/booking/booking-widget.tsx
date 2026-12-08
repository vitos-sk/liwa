"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { createBooking } from "@/app/actions";
import type { BookingResult, BookingState } from "@/lib/booking-schema";
import { BOOKING_SERVICES, formatDuration, formatPrice, getService, type Service } from "@/lib/services";
import { upcomingDays, type BookableDay } from "@/lib/slots";
import { SALON, WEEKDAYS_SHORT } from "@/lib/site";
import { formatLongDate } from "@/lib/time";
import { OpenStatus } from "@/components/open-status";
import { EASE } from "@/components/motion";
import { downloadIcs } from "./ics";

type Step = 1 | 2 | 3;
type Slots =
  | { status: "idle" }
  | { status: "loading"; key: string }
  | { status: "ready"; key: string; list: string[] }
  | { status: "error"; key: string };

const INITIAL: BookingState = { status: "idle" };
const STEP_MOTION = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0, transition: { duration: 0.35, ease: EASE } },
  exit: { opacity: 0, x: -16, transition: { duration: 0.15, ease: "easeIn" as const } },
};

/**
 * Online-Termin in drei Berührungen: Leistung → Uhrzeit → Absenden.
 */
export function BookingWidget() {
  const [round, setRound] = useState(0);
  return <BookingFlow key={round} onRestart={() => setRound((r) => r + 1)} />;
}

function BookingFlow({ onRestart }: { onRestart: () => void }) {
  const [step, setStep] = useState<Step>(1);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [days, setDays] = useState<BookableDay[]>([]);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slots>({ status: "idle" });
  const mountedAt = useRef(0);
  const cache = useRef(new Map<string, string[]>());
  const latestKey = useRef("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const navigated = useRef(false);

  const service = serviceId ? getService(serviceId) : undefined;

  async function loadSlots(svc: string, d: string, list: BookableDay[], autoAdvance = 0): Promise<void> {
    const key = `${svc}|${d}`;
    latestKey.current = key;
    setDate(d);
    setTime(null);

    let result = cache.current.get(key);
    if (!result) {
      setSlots({ status: "loading", key });
      try {
        const res = await fetch(`/api/availability?service=${encodeURIComponent(svc)}&date=${d}`);
        if (!res.ok) throw new Error(String(res.status));
        result = ((await res.json()) as { slots: string[] }).slots;
        cache.current.set(key, result);
      } catch {
        if (latestKey.current === key) setSlots({ status: "error", key });
        return;
      }
    }
    if (latestKey.current !== key) return; // inzwischen anderer Tag gewählt

    // Heute nichts mehr frei? Automatisch zum nächsten offenen Tag.
    if (result.length === 0 && autoAdvance > 0) {
      const next = list.find((x) => x.open && x.date > d);
      if (next) return loadSlots(svc, next.date, list, autoAdvance - 1);
    }
    setSlots({ status: "ready", key, list: result });
  }

  function go(next: Step) {
    navigated.current = true;
    setStep(next);
  }

  function chooseService(s: Service) {
    const list = upcomingDays(new Date());
    setDays(list);
    setServiceId(s.id);
    go(2);
    const first = list.find((x) => x.open);
    if (first) void loadSlots(s.id, first.date, list, 3);
  }

  const [state, formAction, pending] = useActionState(async (prev: BookingState, fd: FormData) => {
    fd.set("startedAt", String(mountedAt.current));
    const r = await createBooking(prev, fd);
    if (r.status === "error" && r.slotTaken && serviceId && date) {
      cache.current.delete(`${serviceId}|${date}`);
      go(2);
      void loadSlots(serviceId, date, days);
    }
    return r;
  }, INITIAL);

  // Zeitpunkt des Ladens: Bots senden schneller ab, als ein Mensch tippen kann.
  useEffect(() => {
    mountedAt.current = Date.now();
  }, []);

  // Fokus folgt dem Ablauf (Tastatur, Screenreader).
  useEffect(() => {
    if (navigated.current) headingRef.current?.focus({ preventScroll: true });
  }, [step, state.status]);

  const error = state.status === "error" ? state : null;
  const done = state.status === "success";

  return (
    <div className="bg-paper relative flex flex-col overflow-hidden rounded-[2rem] p-6 shadow-[0_1px_2px_rgba(42,34,28,0.04),0_32px_80px_-32px_rgba(42,34,28,0.28)] sm:p-8 lg:min-h-[31rem]">
      {/* Fortschritt: eine feine Linie oben */}
      <motion.span
        aria-hidden
        className="bg-gold absolute top-0 left-0 h-0.5"
        initial={false}
        animate={{ width: done ? "100%" : ["0%", "45%", "80%"][step - 1] }}
        transition={{ duration: 0.6, ease: EASE }}
      />

      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.div key="done" {...STEP_MOTION}>
            <Done booking={state.booking} onRestart={onRestart} headingRef={headingRef} />
          </motion.div>
        ) : (
          <motion.div key={step} {...STEP_MOTION} className="flex flex-1 flex-col">
            {step === 1 && (
              <>
                <div className="mb-4 flex items-center justify-between gap-4">
                  <h2 ref={headingRef} tabIndex={-1} className="font-serif text-[1.75rem] leading-none outline-none">
                    Termin
                  </h2>
                  <OpenStatus />
                </div>
                <ul className="-mx-3">
                  {BOOKING_SERVICES.map((s, i) => (
                    <motion.li
                      key={s.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: EASE, delay: 0.04 * i }}
                    >
                      <button
                        type="button"
                        onClick={() => chooseService(s)}
                        className="group hover:bg-cream active:bg-sand flex w-full items-center justify-between gap-4 rounded-2xl px-3 py-3.5 text-left transition-colors duration-200"
                      >
                        <span className="font-medium">{s.name}</span>
                        <span className="text-muted flex items-center gap-3">
                          <span className="tabular-nums">{formatPrice(s)}</span>
                          <Chevron className="-translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
                        </span>
                      </button>
                    </motion.li>
                  ))}
                </ul>
                <p className="text-muted mt-auto pt-6 text-[0.8125rem]">Ohne Anmeldung · in 30 Sekunden</p>
              </>
            )}

            {step === 2 && service && (
              <>
                <Back
                  onClick={() => go(1)}
                  title={service.name}
                  meta={formatDuration(service.durationMin)}
                  headingRef={headingRef}
                />

                <div
                  className="-mx-6 mt-6 flex snap-x scroll-px-6 [scrollbar-width:none] gap-1 overflow-x-auto px-6 pb-1 sm:-mx-8 sm:scroll-px-8 sm:px-8 [&::-webkit-scrollbar]:hidden"
                  role="radiogroup"
                  aria-label="Datum"
                >
                  {days.map((d) => {
                    const active = d.date === date;
                    return (
                      <button
                        key={d.date}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-label={d.open ? formatLongDate(d.date) : `${formatLongDate(d.date)}, geschlossen`}
                        disabled={!d.open}
                        onClick={() => serviceId && loadSlots(serviceId, d.date, days)}
                        className="disabled:text-muted/40 relative flex w-12 shrink-0 snap-start flex-col items-center rounded-2xl py-2 transition-colors"
                      >
                        {active && (
                          <motion.span
                            layoutId="date-pill"
                            className="bg-ink absolute inset-0 rounded-2xl"
                            transition={{ type: "spring", stiffness: 500, damping: 40 }}
                          />
                        )}
                        <span className={`relative text-[0.75rem] ${active ? "text-paper/70" : "text-muted"}`}>
                          {WEEKDAYS_SHORT[d.weekday]}
                        </span>
                        <span
                          className={`relative font-serif text-[1.375rem] leading-tight ${active ? "text-paper" : ""}`}
                        >
                          {Number(d.date.slice(8))}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 min-h-[10rem]" aria-live="polite">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={slots.status === "idle" ? "idle" : `${slots.status}-${slots.key}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      {slots.status === "loading" && (
                        <div className="grid grid-cols-4 gap-2">
                          {Array.from({ length: 8 }, (_, i) => (
                            <span key={i} className="bg-cream h-11 animate-pulse rounded-xl" />
                          ))}
                        </div>
                      )}
                      {slots.status === "error" && (
                        <p className="text-muted text-[0.9375rem]">
                          Zeiten konnten nicht geladen werden.{" "}
                          <button
                            type="button"
                            className="text-ink underline underline-offset-4"
                            onClick={() => serviceId && date && loadSlots(serviceId, date, days)}
                          >
                            Erneut versuchen
                          </button>
                        </p>
                      )}
                      {slots.status === "ready" && slots.list.length === 0 && (
                        <p className="text-muted text-[0.9375rem]">An diesem Tag ist nichts mehr frei.</p>
                      )}
                      {slots.status === "ready" && slots.list.length > 0 && (
                        <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Uhrzeit">
                          {slots.list.map((t, i) => (
                            <motion.button
                              key={t}
                              type="button"
                              role="radio"
                              aria-checked={t === time}
                              onClick={() => {
                                setTime(t);
                                go(3);
                              }}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.3, ease: EASE, delay: Math.min(i * 0.015, 0.25) }}
                              whileTap={{ scale: 0.94 }}
                              className="bg-cream hover:bg-ink hover:text-paper h-11 rounded-xl text-[0.9375rem] tabular-nums transition-colors duration-200"
                            >
                              {t}
                            </motion.button>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
                {error?.slotTaken && (
                  <p className="mt-3 text-[0.875rem] text-red-800" role="alert">
                    {error.message}
                  </p>
                )}
              </>
            )}

            {step === 3 && service && date && time && (
              <>
                <Back
                  onClick={() => go(2)}
                  title={`${formatLongDate(date)}, ${time}`}
                  meta={service.name}
                  headingRef={headingRef}
                />
                <form action={formAction} className="mt-6 flex flex-col gap-3">
                  <input type="hidden" name="serviceId" value={service.id} />
                  <input type="hidden" name="date" value={date} />
                  <input type="hidden" name="time" value={time} />
                  <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                    <input name="website" tabIndex={-1} autoComplete="off" />
                  </div>

                  <Field
                    label="Name"
                    name="name"
                    autoComplete="name"
                    required
                    minLength={2}
                    error={error?.fieldErrors?.name}
                  />
                  <Field
                    label="Telefon"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    error={error?.fieldErrors?.phone}
                  />
                  <Field
                    label="E-Mail (optional)"
                    name="email"
                    type="email"
                    autoComplete="email"
                    error={error?.fieldErrors?.email}
                  />

                  {error && !error.slotTaken && !error.fieldErrors && (
                    <p className="text-[0.875rem] text-red-800" role="alert">
                      {error.message}
                    </p>
                  )}

                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    className="btn btn-gold mt-3 w-full"
                    disabled={pending}
                  >
                    {pending && <Spinner />}
                    {pending ? "Einen Moment …" : "Termin buchen"}
                  </motion.button>
                  <p className="text-muted text-center text-[0.75rem]">
                    Nur für Ihren Termin.{" "}
                    <a href="/datenschutz" className="hover:text-ink underline underline-offset-2">
                      Datenschutz
                    </a>
                  </p>
                </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Back({
  onClick,
  title,
  meta,
  headingRef,
}: {
  onClick: () => void;
  title: string;
  meta: string;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={onClick}
        aria-label="Zurück"
        className="text-muted hover:bg-cream hover:text-ink -ml-2 flex size-10 shrink-0 items-center justify-center rounded-full transition-colors"
      >
        <Chevron className="rotate-180" />
      </button>
      <div className="min-w-0">
        <h2 ref={headingRef} tabIndex={-1} className="text-body truncate font-sans font-medium outline-none">
          {title}
        </h2>
        <p className="text-muted truncate text-[0.8125rem]">{meta}</p>
      </div>
    </div>
  );
}

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string };

/** Feld mit Label im Feld: spart Höhe, bleibt lesbar. */
function Field({ label, error, name, ...rest }: FieldProps) {
  const id = `f-${name}`;
  return (
    <div>
      <div className="relative">
        <input
          id={id}
          name={name}
          placeholder=" "
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          className="peer bg-cream text-body focus:bg-paper h-14 w-full rounded-xl px-4 pt-4 transition-[box-shadow,background-color] duration-200 outline-none focus:shadow-[inset_0_0_0_1.5px_var(--color-gold)] aria-invalid:shadow-[inset_0_0_0_1.5px_#991b1b]"
          {...rest}
        />
        <label
          htmlFor={id}
          className="text-muted pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 transition-all duration-200 peer-focus:top-2 peer-focus:translate-y-0 peer-focus:text-[0.75rem] peer-[:not(:placeholder-shown)]:top-2 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[0.75rem]"
        >
          {label}
        </label>
      </div>
      {error && (
        <p id={`${id}-err`} className="mt-1 text-[0.8125rem] text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}

function Done({
  booking,
  onRestart,
  headingRef,
}: {
  booking: BookingResult;
  onRestart: () => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <div className="py-4 text-center" role="status">
      <svg viewBox="0 0 56 56" className="mx-auto size-14" aria-hidden>
        <motion.circle
          cx="28"
          cy="28"
          r="27"
          fill="none"
          stroke="#B8925A"
          strokeWidth="1.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, ease: EASE }}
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
          transition={{ duration: 0.45, ease: EASE, delay: 0.5 }}
        />
      </svg>
      <h2 ref={headingRef} tabIndex={-1} className="mt-6 font-serif text-[2rem] leading-tight outline-none">
        Bis bald, {booking.name.split(" ")[0]}.
      </h2>
      <p className="text-muted mt-2">
        {booking.serviceName} · {formatLongDate(booking.date)}, {booking.time} Uhr
      </p>

      <button type="button" className="btn btn-ghost mt-8 w-full" onClick={() => downloadIcs(booking)}>
        In den Kalender
      </button>
      <button
        type="button"
        onClick={onRestart}
        className="text-muted hover:text-ink mt-4 text-[0.875rem] underline underline-offset-4"
      >
        Weiteren Termin buchen
      </button>

      {booking.demo && (
        <p className="text-muted/80 mt-8 text-[0.75rem] leading-relaxed">
          Design-Entwurf: Die Buchung wurde nicht gespeichert.
          <br />
          Fragen? {SALON.phone}
        </p>
      )}
    </div>
  );
}

function Chevron({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={`size-4 ${className}`} aria-hidden>
      <path
        d="M6 3l5 5-5 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Spinner() {
  return (
    <span className="border-espresso/30 border-t-espresso size-4 animate-spin rounded-full border-2" aria-hidden />
  );
}

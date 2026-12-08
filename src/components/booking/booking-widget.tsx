"use client";

import { startTransition, useActionState, useEffect, useEffectEvent, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimate } from "motion/react";
import { createBooking } from "@/app/actions";
import type { BookingInput, BookingResult, BookingState } from "@/lib/booking-schema";
import { ALL_SERVICES, BOOKING_SERVICES, formatDuration, formatPrice, getService, type Service } from "@/lib/services";
import { upcomingDays, type BookableDay } from "@/lib/slots";
import { SALON } from "@/lib/site";
import { formatLongDate, formatShortDate, fromMinutes, toMinutes } from "@/lib/time";
import { OpenStatus } from "@/components/open-status";
import { EASE } from "@/components/motion";
import { AutoHeight } from "./auto-height";
import { DateStrip } from "./date-strip";
import { Field } from "./field";
import { BOOK_EVENT } from "./events";
import { downloadIcs } from "./ics";

type Step = 1 | 2 | 3;
type Slots =
  | { status: "idle" }
  | { status: "loading"; key: string }
  | { status: "ready"; key: string; list: string[] }
  | { status: "error"; key: string };

type Contact = { name: string; phone: string; email: string };
type ContactKey = keyof Contact;

const INITIAL: BookingState = { status: "idle" };
const MORE_SERVICES = ALL_SERVICES.filter((s) => s.bookable && !BOOKING_SERVICES.includes(s));

const STEP_MOTION = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0, transition: { duration: 0.4, ease: EASE } },
  exit: { opacity: 0, x: -20, transition: { duration: 0.16, ease: "easeIn" as const } },
};

function validate(c: Contact): Partial<Record<ContactKey, string>> {
  const e: Partial<Record<ContactKey, string>> = {};
  if (c.name.trim().length < 2) e.name = "Bitte geben Sie Ihren Namen an.";
  const digits = c.phone.replace(/\D/g, "");
  if (!c.phone.trim()) e.phone = "Damit wir Sie bei Änderungen erreichen.";
  else if (digits.length < 6) e.phone = "Die Nummer scheint unvollständig zu sein.";
  if (c.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email.trim()))
    e.email = "Bitte prüfen Sie die E-Mail-Adresse.";
  return e;
}

const endTime = (time: string, min: number) => fromMinutes(toMinutes(time) + min);

/**
 * Online-Termin in drei Schritten: Leistung → Uhrzeit → Kontakt.
 */
export function BookingWidget() {
  const [round, setRound] = useState(0);
  const [scope, animate] = useAnimate<HTMLDivElement>();

  // Klick auf irgendeinen "Termin"-Link: Karte kurz golden aufleuchten lassen.
  useEffect(() => {
    const pulse = () =>
      animate(
        scope.current,
        { boxShadow: ["0 0 0 0px rgba(184,146,90,0.45)", "0 0 0 14px rgba(184,146,90,0)"] },
        { duration: 1.1, delay: 0.45, ease: "easeOut" },
      );
    const onClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest('a[href="#termin"]')) pulse();
    };
    document.addEventListener("click", onClick);
    window.addEventListener(BOOK_EVENT, pulse);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener(BOOK_EVENT, pulse);
    };
  }, [animate, scope]);

  return (
    <div ref={scope} className="rounded-[2rem]">
      <BookingFlow key={round} onRestart={() => setRound((r) => r + 1)} />
    </div>
  );
}

function BookingFlow({ onRestart }: { onRestart: () => void }) {
  const [step, setStep] = useState<Step>(1);
  const [showMore, setShowMore] = useState(false);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [days, setDays] = useState<BookableDay[]>([]);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slots>({ status: "idle" });
  const [contact, setContact] = useState<Contact>({ name: "", phone: "", email: "" });
  const [touched, setTouched] = useState<Partial<Record<ContactKey, boolean>>>({});
  const [submitted, setSubmitted] = useState<Contact | null>(null);

  const card = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fieldRefs = {
    name: useRef<HTMLInputElement>(null),
    phone: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
  };
  const mountedAt = useRef(0);
  const cache = useRef(new Map<string, string[]>());
  const latestKey = useRef("");
  const navigated = useRef(false);

  const service = serviceId ? getService(serviceId) : undefined;

  async function loadSlots(svc: string, d: string, list: BookableDay[], autoAdvance = 0): Promise<void> {
    const key = `${svc}|${d}`;
    latestKey.current = key;
    setDate(d);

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
    // Gleiche Leistung erneut gewählt: Tag und Zeit behalten.
    if (s.id !== serviceId) {
      setServiceId(s.id);
      setTime(null);
      const first = list.find((x) => x.open);
      if (first) void loadSlots(s.id, first.date, list, 5);
    }
    go(2);
  }

  function chooseDate(d: string) {
    if (!serviceId) return;
    setTime(null);
    void loadSlots(serviceId, d, days);
  }

  // "Buchen" aus der Preisliste
  const onExternalBook = useEffectEvent((id: string) => {
    const s = getService(id);
    if (s?.bookable) chooseService(s);
  });
  useEffect(() => {
    const handler = (e: Event) => onExternalBook((e as CustomEvent<string>).detail);
    window.addEventListener(BOOK_EVENT, handler);
    return () => window.removeEventListener(BOOK_EVENT, handler);
  }, []);

  const [state, dispatch, pending] = useActionState(async (prev: BookingState, fd: FormData) => {
    fd.set("startedAt", String(mountedAt.current));
    const r = await createBooking(prev, fd);
    if (r.status === "error" && r.slotTaken && serviceId && date) {
      cache.current.delete(`${serviceId}|${date}`);
      setTime(null);
      go(2);
      void loadSlots(serviceId, date, days);
    }
    return r;
  }, INITIAL);

  useEffect(() => {
    mountedAt.current = Date.now();
  }, []);

  // Fokus & Sichtbarkeit folgen dem Ablauf.
  useEffect(() => {
    if (!navigated.current) return;
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (step === 3 && state.status !== "success" && fine && !contact.name)
      fieldRefs.name.current?.focus({ preventScroll: true });
    else headingRef.current?.focus({ preventScroll: true });

    const r = card.current?.getBoundingClientRect();
    if (r && (r.top < 0 || r.top > window.innerHeight * 0.6)) {
      card.current?.closest("#termin")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, state.status]);

  // Escape = ein Schritt zurück
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && step > 1 && state.status !== "success") go((step - 1) as Step);
  };

  const errors = validate(contact);
  const serverErrors = state.status === "error" ? state.fieldErrors : undefined;
  const fieldError = (k: ContactKey) => {
    if (touched[k] && errors[k]) return errors[k];
    const srv = serverErrors?.[k as keyof BookingInput];
    return srv && submitted?.[k] === contact[k] ? srv : undefined;
  };
  const setField = (k: ContactKey) => (v: string) =>
    setContact((c) => ({ ...c, [k]: k === "phone" ? v.replace(/[^+0-9 ()/-]/g, "") : v }));

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTouched({ name: true, phone: true, email: true });
    const first = (["name", "phone", "email"] as const).find((k) => errors[k]);
    if (first) {
      fieldRefs[first].current?.focus();
      return;
    }
    const fd = new FormData(e.currentTarget);
    setSubmitted(contact);
    startTransition(() => dispatch(fd));
  }

  const generalError = state.status === "error" && !state.fieldErrors ? state : null;
  const done = state.status === "success";

  return (
    <div
      ref={card}
      onKeyDown={onKeyDown}
      className="bg-paper relative overflow-hidden rounded-[2rem] p-6 shadow-[0_1px_2px_rgba(42,34,28,0.04),0_32px_80px_-32px_rgba(42,34,28,0.28)] sm:p-8"
    >
      {/* Fortschritt: eine feine Goldlinie */}
      <motion.span
        aria-hidden
        className="bg-gold absolute top-0 left-0 h-0.5"
        initial={false}
        animate={{ width: done ? "100%" : ["0%", "45%", "80%"][step - 1] }}
        transition={{ duration: 0.6, ease: EASE }}
      />

      <AutoHeight>
        <AnimatePresence mode="wait" initial={false}>
          {done ? (
            <motion.div key="done" {...STEP_MOTION}>
              <Done booking={state.booking} onRestart={onRestart} headingRef={headingRef} />
            </motion.div>
          ) : (
            <motion.div key={step} {...STEP_MOTION}>
              {/* ───────── 1 · Leistung ───────── */}
              {step === 1 && (
                <section aria-labelledby="bk-title">
                  <div className="mb-4 flex items-center justify-between gap-4">
                    <h2
                      id="bk-title"
                      ref={headingRef}
                      tabIndex={-1}
                      className="font-serif text-[2rem] leading-none outline-none"
                    >
                      Termin
                    </h2>
                    <OpenStatus />
                  </div>

                  <ul className="-mx-3">
                    {BOOKING_SERVICES.map((s, i) => (
                      <ServiceRow
                        key={s.id}
                        service={s}
                        index={i}
                        selected={s.id === serviceId}
                        onSelect={chooseService}
                      />
                    ))}
                    <AnimatePresence initial={false}>
                      {showMore &&
                        MORE_SERVICES.map((s, i) => (
                          <ServiceRow
                            key={s.id}
                            service={s}
                            index={i}
                            selected={s.id === serviceId}
                            onSelect={chooseService}
                          />
                        ))}
                    </AnimatePresence>
                  </ul>

                  <div className="mt-4 flex items-center justify-between gap-4 text-[0.8125rem]">
                    <span className="text-muted">Ohne Anmeldung · in 30 Sekunden</span>
                    {MORE_SERVICES.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowMore((v) => !v)}
                        aria-expanded={showMore}
                        className="text-ink decoration-gold/50 hover:decoration-gold shrink-0 underline underline-offset-4"
                      >
                        {showMore ? "Weniger" : `+${MORE_SERVICES.length} weitere`}
                      </button>
                    )}
                  </div>
                </section>
              )}

              {/* ───────── 2 · Tag & Uhrzeit ───────── */}
              {step === 2 && service && (
                <section aria-labelledby="bk-title">
                  <Header
                    step={2}
                    onBack={() => go(1)}
                    title="Wann passt es Ihnen?"
                    meta={`${service.name} · ${formatDuration(service.durationMin)}`}
                    headingRef={headingRef}
                  />

                  <div className="mt-6">
                    <DateStrip days={days} value={date} onChange={chooseDate} />
                  </div>

                  <div className="mt-5 min-h-[9rem]" aria-live="polite" aria-busy={slots.status === "loading"}>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={slots.status === "idle" ? "idle" : `${slots.status}-${slots.key}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                      >
                        {slots.status === "loading" && (
                          <div className="grid grid-cols-4 gap-2" aria-label="Freie Zeiten werden geladen">
                            {Array.from({ length: 8 }, (_, i) => (
                              <span
                                key={i}
                                className="bg-cream h-11 animate-pulse rounded-xl"
                                style={{ animationDelay: `${i * 60}ms` }}
                              />
                            ))}
                          </div>
                        )}
                        {slots.status === "error" && (
                          <Notice>
                            Freie Zeiten konnten nicht geladen werden.
                            <button
                              type="button"
                              className="text-ink mt-2 block font-medium underline underline-offset-4"
                              onClick={() => date && chooseDate(date)}
                            >
                              Erneut versuchen
                            </button>
                          </Notice>
                        )}
                        {slots.status === "ready" && slots.list.length === 0 && (
                          <Notice>
                            An diesem Tag ist leider alles vergeben.
                            <NextFreeDay
                              days={days}
                              date={date}
                              onPick={(d) => serviceId && loadSlots(serviceId, d, days, 5)}
                            />
                          </Notice>
                        )}
                        {slots.status === "ready" && slots.list.length > 0 && (
                          <TimeGrid
                            slots={slots.list}
                            value={time}
                            onPick={(t) => {
                              setTime(t);
                              go(3);
                            }}
                          />
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {state.status === "error" && state.slotTaken && (
                    <p role="alert" className="mt-4 rounded-xl bg-[#fbf1ef] px-4 py-3 text-[0.875rem] text-[#a3392c]">
                      {state.message}
                    </p>
                  )}
                </section>
              )}

              {/* ───────── 3 · Kontakt ───────── */}
              {step === 3 && service && date && time && (
                <section aria-labelledby="bk-title">
                  <Header
                    step={3}
                    onBack={() => go(2)}
                    title="Fast geschafft"
                    meta="Wie erreichen wir Sie?"
                    headingRef={headingRef}
                  />

                  <dl className="bg-cream divide-line/70 mt-6 divide-y rounded-2xl px-4 text-[0.9375rem]">
                    <SummaryRow
                      label={service.name}
                      value={`${formatPrice(service)}`}
                      onEdit={() => go(1)}
                      editLabel="Leistung ändern"
                    />
                    <SummaryRow
                      label={formatShortDate(date)}
                      value={`${time} – ${endTime(time, service.durationMin)}`}
                      onEdit={() => go(2)}
                      editLabel="Zeit ändern"
                    />
                  </dl>

                  <form onSubmit={onSubmit} noValidate className="mt-5 flex flex-col gap-3">
                    <input type="hidden" name="serviceId" value={service.id} />
                    <input type="hidden" name="date" value={date} />
                    <input type="hidden" name="time" value={time} />
                    <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                      <input name="website" tabIndex={-1} autoComplete="off" />
                    </div>

                    <Field
                      ref={fieldRefs.name}
                      name="name"
                      label="Vor- und Nachname"
                      autoComplete="name"
                      autoCapitalize="words"
                      enterKeyHint="next"
                      value={contact.name}
                      onValue={setField("name")}
                      onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                      error={fieldError("name")}
                      valid={touched.name && !errors.name}
                    />
                    <Field
                      ref={fieldRefs.phone}
                      name="phone"
                      label="Telefon"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      enterKeyHint="next"
                      value={contact.phone}
                      onValue={setField("phone")}
                      onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                      error={fieldError("phone")}
                      valid={touched.phone && !errors.phone}
                    />
                    <Field
                      ref={fieldRefs.email}
                      name="email"
                      label="E-Mail (optional)"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="off"
                      spellCheck={false}
                      enterKeyHint="done"
                      value={contact.email}
                      onValue={setField("email")}
                      onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                      error={fieldError("email")}
                      valid={touched.email && !!contact.email && !errors.email}
                      hint={!contact.email ? "Für Bestätigung und Storno-Link" : undefined}
                    />

                    <AnimatePresence>
                      {generalError && !generalError.slotTaken && (
                        <motion.p
                          role="alert"
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="rounded-xl bg-[#fbf1ef] px-4 py-3 text-[0.875rem] text-[#a3392c]"
                        >
                          {generalError.message}{" "}
                          <a href={SALON.phoneHref} className="font-medium underline underline-offset-2">
                            {SALON.phone}
                          </a>
                        </motion.p>
                      )}
                    </AnimatePresence>

                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      className="btn btn-gold mt-2 w-full"
                      disabled={pending}
                      aria-busy={pending}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={pending ? "p" : "i"}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18 }}
                          className="flex items-center gap-2"
                        >
                          {pending ? (
                            <>
                              <Spinner /> Wird gebucht …
                            </>
                          ) : (
                            <>Termin buchen · {time} Uhr</>
                          )}
                        </motion.span>
                      </AnimatePresence>
                    </motion.button>

                    <p className="text-muted text-center text-[0.75rem] leading-relaxed">
                      Kostenlos · Daten nur für Ihren Termin ·{" "}
                      <a href="/datenschutz" className="hover:text-ink underline underline-offset-2">
                        Datenschutz
                      </a>
                    </p>
                  </form>
                </section>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </AutoHeight>
    </div>
  );
}

/* ───────────────────────── Bausteine ───────────────────────── */

function ServiceRow({
  service: s,
  index,
  selected,
  onSelect,
}: {
  service: Service;
  index: number;
  selected: boolean;
  onSelect: (s: Service) => void;
}) {
  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4, transition: { duration: 0.15 } }}
      transition={{ duration: 0.4, ease: EASE, delay: 0.035 * index }}
    >
      <button
        type="button"
        onClick={() => onSelect(s)}
        className="group hover:bg-cream active:bg-sand focus-visible:bg-cream flex w-full items-center justify-between gap-4 rounded-2xl px-3 py-3 text-left transition-colors duration-200"
      >
        <span className="min-w-0">
          <span className="flex items-center gap-2 font-medium">
            {s.name}
            {selected && <span className="bg-gold size-1.5 rounded-full" aria-label="zuletzt gewählt" />}
          </span>
          <span className="text-muted block text-[0.8125rem]">{formatDuration(s.durationMin)}</span>
        </span>
        <span className="text-muted flex items-center gap-2">
          <span className="group-hover:text-ink tabular-nums transition-colors">{formatPrice(s)}</span>
          <Chevron className="-translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100" />
        </span>
      </button>
    </motion.li>
  );
}

function TimeGrid({ slots, value, onPick }: { slots: string[]; value: string | null; onPick: (t: string) => void }) {
  const groups = [
    { label: "Vormittag", list: slots.filter((t) => t < "12:00") },
    { label: "Nachmittag", list: slots.filter((t) => t >= "12:00") },
  ].filter((g) => g.list.length);

  let n = 0;
  return (
    <div className="flex flex-col gap-4" role="radiogroup" aria-label="Uhrzeit">
      {groups.map((g) => (
        <div key={g.label}>
          <p className="text-muted mb-2 text-[0.75rem] tracking-[0.12em] uppercase">{g.label}</p>
          <div className="grid grid-cols-4 gap-2">
            {g.list.map((t) => {
              const active = t === value;
              const i = n++;
              return (
                <motion.button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onPick(t)}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: EASE, delay: Math.min(i * 0.015, 0.25) }}
                  whileTap={{ scale: 0.94 }}
                  className={`relative h-11 rounded-xl text-[0.9375rem] tabular-nums transition-colors duration-200 ${
                    active ? "text-paper" : "bg-cream hover:bg-sand"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="time-pill"
                      className="bg-ink absolute inset-0 rounded-xl"
                      transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    />
                  )}
                  <span className="relative">{t}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function Header({
  step,
  onBack,
  title,
  meta,
  headingRef,
}: {
  step: number;
  onBack: () => void;
  title: string;
  meta: string;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={onBack}
        aria-label="Zurück"
        className="text-muted hover:bg-cream hover:text-ink -ml-2 flex size-10 shrink-0 items-center justify-center rounded-full transition-colors"
      >
        <Chevron className="rotate-180" />
      </button>
      <div className="min-w-0 flex-1">
        <h2
          id="bk-title"
          ref={headingRef}
          tabIndex={-1}
          className="truncate font-serif text-[1.5rem] leading-tight outline-none"
        >
          {title}
        </h2>
        <p className="text-muted truncate text-[0.8125rem]">{meta}</p>
      </div>
      <span className="text-muted shrink-0 font-serif text-[0.9375rem] italic" aria-label={`Schritt ${step} von 3`}>
        {step}/3
      </span>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  onEdit,
  editLabel,
}: {
  label: string;
  value: string;
  onEdit: () => void;
  editLabel: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <dt className="min-w-0 truncate font-medium">{label}</dt>
      <dd className="flex shrink-0 items-center gap-3">
        <span className="text-muted tabular-nums">{value}</span>
        <button
          type="button"
          onClick={onEdit}
          aria-label={editLabel}
          className="text-gold-deep decoration-gold/40 hover:decoration-gold text-[0.8125rem] underline underline-offset-4"
        >
          Ändern
        </button>
      </dd>
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return <div className="bg-cream text-muted rounded-2xl px-5 py-4 text-[0.9375rem]">{children}</div>;
}

function NextFreeDay({
  days,
  date,
  onPick,
}: {
  days: BookableDay[];
  date: string | null;
  onPick: (d: string) => void;
}) {
  const next = days.find((d) => d.open && date !== null && d.date > date);
  if (!next) return null;
  return (
    <button
      type="button"
      onClick={() => onPick(next.date)}
      className="text-ink decoration-gold/50 hover:decoration-gold mt-2 block font-medium underline underline-offset-4"
    >
      Nächsten freien Tag zeigen →
    </button>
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
    <div className="pt-2 text-center" role="status">
      <svg viewBox="0 0 56 56" className="mx-auto size-16" aria-hidden>
        <motion.circle
          cx="28"
          cy="28"
          r="27"
          fill="none"
          stroke="#B8925A"
          strokeWidth="1.25"
          initial={{ pathLength: 0, rotate: -90 }}
          animate={{ pathLength: 1, rotate: -90 }}
          style={{ transformOrigin: "center" }}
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
          transition={{ duration: 0.45, ease: EASE, delay: 0.55 }}
        />
      </svg>

      <h2 ref={headingRef} tabIndex={-1} className="mt-6 font-serif text-[2.25rem] leading-none outline-none">
        Bis bald, {booking.name.trim().split(/\s+/)[0]}.
      </h2>
      <p className="text-muted mt-3">Ihr Termin ist eingetragen.</p>

      <div className="bg-cream mt-6 rounded-2xl px-5 py-4 text-left">
        <p className="font-medium">{booking.serviceName}</p>
        <p className="text-muted text-[0.9375rem] tabular-nums">
          {formatLongDate(booking.date)} · {booking.time} – {endTime(booking.time, booking.durationMin)} Uhr
        </p>
        <div className="border-line/70 mt-3 flex items-center justify-between gap-3 border-t pt-3 text-[0.875rem]">
          <span className="text-muted truncate">
            {SALON.street}, {SALON.district}
          </span>
          <a
            href={SALON.mapsUrl}
            target="_blank"
            rel="noopener"
            className="text-gold-deep decoration-gold/40 shrink-0 underline underline-offset-4"
          >
            Route
          </a>
        </div>
      </div>

      <button type="button" className="btn btn-ghost mt-4 w-full" onClick={() => downloadIcs(booking)}>
        <CalendarIcon /> In den Kalender
      </button>
      <button
        type="button"
        onClick={onRestart}
        className="text-muted hover:text-ink mt-4 text-[0.875rem] underline underline-offset-4"
      >
        Weiteren Termin buchen
      </button>

      {booking.demo && (
        <p className="text-muted/80 border-line/70 mt-6 border-t pt-4 text-[0.75rem] leading-relaxed">
          Design-Entwurf: Diese Buchung wurde nicht gespeichert.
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
    <span className="border-espresso/25 border-t-espresso size-4 animate-spin rounded-full border-2" aria-hidden />
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-[18px]" aria-hidden>
      <rect x="3" y="4.5" width="14" height="12.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3 8.5h14M7 2.5v3M13 2.5v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

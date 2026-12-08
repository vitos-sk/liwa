"use client";

import { startTransition, useActionState, useEffect, useEffectEvent, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimate } from "motion/react";
import { createBooking, joinWaitlistAction } from "@/app/actions";
import type { BookingInput, BookingResult, BookingState, WaitlistState } from "@/lib/booking-schema";
import { formatDuration, formatPrice, getService, type Service } from "@/lib/services";
import { upcomingDays, type BookableDay } from "@/lib/slots";
import { SALON } from "@/lib/site";
import { formatLongDate, formatShortDate, fromMinutes, isValidDate, toMinutes } from "@/lib/time";
import { nextFreeLabel, useNextFree } from "@/lib/use-next-free";
import { OpenStatus } from "@/components/open-status";
import { PhoneLink } from "@/components/phone-link";
import { EASE } from "@/components/motion";
import { AutoHeight } from "./auto-height";
import { DateStrip } from "./date-strip";
import { Field } from "./field";
import { BOOK_EVENT, type BookRequest } from "./events";
import { downloadIcs } from "./ics";
import { addSiteBooking } from "@/lib/demo-bookings";

type Step = 1 | 2 | 3;
type Slots =
  | { status: "idle" }
  | { status: "loading"; key: string }
  | { status: "ready"; key: string; list: string[] }
  | { status: "error"; key: string };

type Contact = { name: string; phone: string; email: string };
type ContactKey = keyof Contact;

export type BookingServices = { featured: Service[]; more: Service[] };

const INITIAL: BookingState = { status: "idle" };

// Nur opacity + transform als String: motion übergibt das an die Web Animations API (Grafikkarte, ohne Ruckeln)
const STEP_MOTION = {
  initial: { opacity: 0, transform: "translate3d(16px,0,0)" },
  animate: { opacity: 1, transform: "translate3d(0px,0,0)", transition: { duration: 0.35, ease: EASE } },
  exit: { opacity: 0, transform: "translate3d(-12px,0,0)", transition: { duration: 0.14, ease: "easeIn" as const } },
};

const FADE = {
  initial: { opacity: 0, transform: "translate3d(0,8px,0)" },
  animate: { opacity: 1, transform: "translate3d(0,0px,0)", transition: { duration: 0.35, ease: EASE } },
  exit: { opacity: 0, transition: { duration: 0.14 } },
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(c: Contact): Partial<Record<ContactKey, string>> {
  const e: Partial<Record<ContactKey, string>> = {};
  if (c.name.trim().length < 2) e.name = "Bitte geben Sie Ihren Namen an.";
  const digits = c.phone.replace(/\D/g, "");
  if (!c.phone.trim()) e.phone = "Damit wir Sie bei Änderungen erreichen.";
  else if (digits.length < 6) e.phone = "Die Nummer scheint unvollständig zu sein.";
  if (c.email.trim() && !EMAIL_RE.test(c.email.trim())) e.email = "Bitte prüfen Sie die E-Mail-Adresse.";
  return e;
}

const endTime = (time: string, min: number) => fromMinutes(toMinutes(time) + min);

/**
 * Online-Termin. Startet zugeklappt (ruhiger erster Eindruck, zeigt den nächsten freien Termin)
 * und öffnet sich per Klick, Hover (Maus) oder über jeden "Termin"-Link der Seite.
 * Danach drei Schritte: Leistung → Uhrzeit → Kontakt.
 */
export function BookingWidget({ services }: { services: BookingServices }) {
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0);
  const [request, setRequest] = useState<BookRequest | null>(null);
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pulse = useEffectEvent(() => {
    if (!scope.current) return;
    animate(
      scope.current,
      { boxShadow: ["0 0 0 0px rgba(184,146,90,0.45)", "0 0 0 14px rgba(184,146,90,0)"] },
      { duration: 1.1, delay: 0.45, ease: "easeOut" },
    );
  });

  const openWith = useEffectEvent((req: BookRequest | null) => {
    if (req?.serviceId) {
      setRequest(req);
      setRound((r) => r + 1); // frischer Ablauf mit dieser Leistung
    }
    setOpen(true);
    pulse();
  });

  useEffect(() => {
    // Deep-Link aus E-Mail (Warteliste): /?leistung=…&datum=…#termin
    const q = new URLSearchParams(window.location.search);
    const serviceId = q.get("leistung") ?? undefined;
    const date = q.get("datum") ?? undefined;
    // URL ist externer Zustand: einmalig beim Laden übernehmen.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (serviceId) openWith({ serviceId, date: date && isValidDate(date) ? date : undefined });
    else if (window.location.hash === "#termin") openWith(null);

    const onClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest('a[href="#termin"]')) openWith(null);
    };
    const onBook = (e: Event) => openWith((e as CustomEvent<BookRequest>).detail ?? null);
    document.addEventListener("click", onClick);
    window.addEventListener(BOOK_EVENT, onBook);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener(BOOK_EVENT, onBook);
    };
  }, []);

  // Maus: kurz verweilen öffnet (kein versehentliches Aufklappen beim Vorbeifahren)
  const onPointerEnter = (e: React.PointerEvent) => {
    if (open || e.pointerType !== "mouse") return;
    hoverTimer.current = setTimeout(() => setOpen(true), 180);
  };
  const onPointerLeave = () => hoverTimer.current && clearTimeout(hoverTimer.current);

  return (
    <div
      ref={scope}
      className="min-w-0 rounded-[var(--radius-card)]"
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <div className="bg-paper ring-blush-deep/70 relative overflow-hidden rounded-[var(--radius-card)] shadow-[0_1px_2px_rgba(42,34,28,0.04),0_40px_80px_-36px_rgba(122,74,60,0.35)] ring-1">
        <AutoHeight>
          <AnimatePresence mode="wait" initial={false}>
            {open ? (
              <motion.div key={`flow-${round}`} {...FADE} id="booking-panel">
                <BookingFlow
                  services={services}
                  request={request}
                  onRestart={() => {
                    setRequest(null);
                    setRound((r) => r + 1);
                  }}
                  onCollapse={() => setOpen(false)}
                />
              </motion.div>
            ) : (
              <motion.div key="teaser" {...FADE}>
                <Teaser onOpen={() => setOpen(true)} />
              </motion.div>
            )}
          </AnimatePresence>
        </AutoHeight>
      </div>
    </div>
  );
}

/** Zugeklappter Zustand: nächster freier Termin + ein Knopf. */
function Teaser({ onOpen }: { onOpen: () => void }) {
  const next = useNextFree();
  const label = next ? nextFreeLabel(next) : null;

  return (
    <div className="p-6 sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-serif text-[2rem] leading-none">Termin</h2>
        <OpenStatus />
      </div>

      <button
        type="button"
        onClick={onOpen}
        aria-expanded={false}
        aria-controls="booking-panel"
        className="group mt-6 block w-full text-left"
      >
        <span className="text-muted block text-[0.8125rem]" aria-live="polite">
          {next === undefined ? "Freie Zeiten werden geladen …" : label ? label.lead : "Online-Termin"}
        </span>
        <span className="mt-1 flex items-baseline gap-2">
          {next === undefined ? (
            <span className="bg-cream block h-[3.5rem] w-40 animate-pulse rounded-md" aria-hidden />
          ) : next ? (
            <motion.span
              key={`${next.date}-${next.time}`}
              initial={{ opacity: 0, transform: "translate3d(0,12px,0)" }}
              animate={{ opacity: 1, transform: "translate3d(0,0px,0)" }}
              transition={{ duration: 0.6, ease: EASE }}
              className="text-rose font-serif text-[3.75rem] leading-[0.95] tabular-nums"
            >
              {next.time}
              <span className="text-muted ml-2 font-sans text-[1rem]">Uhr</span>
            </motion.span>
          ) : (
            <span className="font-serif text-[2.25rem] leading-tight">Wunschzeit wählen</span>
          )}
        </span>

        <span className="btn btn-primary mt-6 w-full">
          Termin wählen
          <svg
            viewBox="0 0 16 16"
            className="size-4 transition-transform duration-300 group-hover:translate-y-0.5"
            aria-hidden
          >
            <path
              d="M3.5 6l4.5 4.5L12.5 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>

      <p className="text-muted mt-4 text-center text-[0.8125rem]">Ohne Anmeldung · in 30 Sekunden · kostenlos</p>
    </div>
  );
}

function BookingFlow({
  services,
  request,
  onRestart,
  onCollapse,
}: {
  services: BookingServices;
  request: BookRequest | null;
  onRestart: () => void;
  onCollapse: () => void;
}) {
  const all = [...services.featured, ...services.more];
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
  const [waitlistOpen, setWaitlistOpen] = useState(false);

  const card = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const focusField = (k: ContactKey) => ({ name: nameRef, phone: phoneRef, email: emailRef })[k].current?.focus();
  const mountedAt = useRef(0);
  const cache = useRef(new Map<string, string[]>());
  const latestKey = useRef("");
  const navigated = useRef(false);

  const service = serviceId ? getService(serviceId, all) : undefined;

  async function loadSlots(svc: string, d: string, list: BookableDay[], autoAdvance = 0): Promise<void> {
    const key = `${svc}|${d}`;
    latestKey.current = key;
    setDate(d);
    setWaitlistOpen(false);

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

  function chooseService(s: Service, preferDate?: string) {
    const list = upcomingDays(new Date());
    setDays(list);
    const preferred = preferDate ? list.find((x) => x.open && x.date === preferDate) : undefined;
    // Gleiche Leistung erneut gewählt: Tag und Zeit behalten.
    if (s.id !== serviceId || preferred) {
      setServiceId(s.id);
      setTime(null);
      if (preferred) void loadSlots(s.id, preferred.date, list);
      else {
        const first = list.find((x) => x.open);
        if (first) void loadSlots(s.id, first.date, list, 5);
      }
    }
    go(2);
  }

  function chooseDate(d: string) {
    if (!serviceId) return;
    setTime(null);
    void loadSlots(serviceId, d, days);
  }

  // Start mit vorgewählter Leistung (Preisliste, Warteliste-Link)
  const onRequest = useEffectEvent(() => {
    const s = request?.serviceId ? getService(request.serviceId, all) : undefined;
    if (s?.bookable) chooseService(s, request?.date);
  });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- einmalig: vorgewählte Leistung übernehmen
    onRequest();
    mountedAt.current = Date.now();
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

  // Demo: Buchung im Browser merken, damit sie in der Demo-Verwaltung erscheint.
  useEffect(() => {
    if (state.status !== "success" || !state.booking.demo) return;
    const b = state.booking;
    addSiteBooking({
      serviceId: b.serviceId,
      serviceName: b.serviceName,
      date: b.date,
      time: b.time,
      durationMin: b.durationMin,
      name: b.name,
      phone: contact.phone,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // Fokus & Sichtbarkeit folgen dem Ablauf.
  useEffect(() => {
    if (!navigated.current) {
      // Beim Aufklappen: Überschrift fokussieren, damit Screenreader den neuen Inhalt ansagen.
      headingRef.current?.focus({ preventScroll: true });
      return;
    }
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (step === 3 && state.status !== "success" && fine && !contact.name)
      nameRef.current?.focus({ preventScroll: true });
    else headingRef.current?.focus({ preventScroll: true });

    const r = card.current?.getBoundingClientRect();
    if (r && (r.top < 0 || r.top > window.innerHeight * 0.6)) {
      card.current?.closest("#termin")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, state.status]);

  // Escape = ein Schritt zurück (bzw. zuklappen)
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Escape" || state.status === "success") return;
    if (step > 1) go((step - 1) as Step);
    else onCollapse();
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
      focusField(first);
      return;
    }
    const fd = new FormData(e.currentTarget);
    setSubmitted(contact);
    startTransition(() => dispatch(fd));
  }

  const generalError = state.status === "error" && !state.fieldErrors ? state : null;
  const done = state.status === "success";

  return (
    <div ref={card} onKeyDown={onKeyDown} className="relative p-6 sm:p-8">
      {/* Fortschritt: eine feine Goldlinie */}
      <motion.span
        aria-hidden
        className="bg-gold absolute top-0 left-0 h-0.5"
        initial={{ width: "0%" }}
        animate={{ width: done ? "100%" : ["12%", "45%", "80%"][step - 1] }}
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
                      Was darf es sein?
                    </h2>
                    <button
                      type="button"
                      onClick={onCollapse}
                      aria-label="Termin-Auswahl zuklappen"
                      className="text-muted hover:bg-cream hover:text-ink -mr-2 flex size-10 shrink-0 items-center justify-center rounded-md transition-colors"
                    >
                      <Chevron className="-rotate-90" />
                    </button>
                  </div>

                  <ul className="-mx-3">
                    {services.featured.map((s, i) => (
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
                        services.more.map((s, i) => (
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
                    {services.more.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowMore((v) => !v)}
                        aria-expanded={showMore}
                        className="text-ink decoration-gold/50 hover:decoration-gold shrink-0 py-2 underline underline-offset-4"
                      >
                        {showMore ? "Weniger" : `+${services.more.length} weitere`}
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
                                className="bg-cream h-11 animate-pulse rounded-md"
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
                        {slots.status === "ready" && slots.list.length === 0 && date && (
                          <>
                            <Notice>
                              An diesem Tag ist leider alles vergeben.
                              <NextFreeDay
                                days={days}
                                date={date}
                                onPick={(d) => serviceId && loadSlots(serviceId, d, days, 5)}
                              />
                            </Notice>
                            <Waitlist service={service} date={date} defaultName={contact.name} prominent />
                          </>
                        )}
                        {slots.status === "ready" && slots.list.length > 0 && date && (
                          <>
                            <TimeGrid
                              slots={slots.list}
                              value={time}
                              onPick={(t) => {
                                setTime(t);
                                go(3);
                              }}
                            />
                            {waitlistOpen ? (
                              <Waitlist service={service} date={date} defaultName={contact.name} />
                            ) : (
                              <button
                                type="button"
                                onClick={() => setWaitlistOpen(true)}
                                className="text-muted hover:text-ink mt-5 py-1 text-[0.8125rem] underline decoration-1 underline-offset-4"
                              >
                                Wunschzeit nicht dabei? Benachrichtigen lassen
                              </button>
                            )}
                          </>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {state.status === "error" && state.slotTaken && (
                    <p role="alert" className="mt-4 rounded-md bg-[#fbf1ef] px-4 py-3 text-[0.875rem] text-[#a3392c]">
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

                  <dl className="bg-cream divide-line/70 mt-6 divide-y rounded-lg px-4 text-[0.9375rem]">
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
                      ref={nameRef}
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
                      ref={phoneRef}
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
                      ref={emailRef}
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
                      hint={!contact.email ? "Für Bestätigung, Erinnerung am Vortag und Umbuchen" : undefined}
                    />

                    <AnimatePresence>
                      {generalError && !generalError.slotTaken && (
                        <motion.p
                          role="alert"
                          initial={{ opacity: 0, transform: "translate3d(0,-4px,0)" }}
                          animate={{ opacity: 1, transform: "translate3d(0,0px,0)" }}
                          exit={{ opacity: 0 }}
                          className="rounded-md bg-[#fbf1ef] px-4 py-3 text-[0.875rem] text-[#a3392c]"
                        >
                          {generalError.message} <PhoneLink className="font-medium underline underline-offset-2" />
                        </motion.p>
                      )}
                    </AnimatePresence>

                    <button
                      type="submit"
                      className="btn btn-primary mt-2 w-full"
                      disabled={pending}
                      aria-busy={pending}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={pending ? "p" : "i"}
                          initial={{ opacity: 0, transform: "translate3d(0,6px,0)" }}
                          animate={{ opacity: 1, transform: "translate3d(0,0px,0)" }}
                          exit={{ opacity: 0, transform: "translate3d(0,-6px,0)" }}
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
                    </button>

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

/** "Benachrichtigen, wenn an diesem Tag etwas frei wird" */
function Waitlist({
  service,
  date,
  defaultName,
  prominent = false,
}: {
  service: Service;
  date: string;
  defaultName: string;
  prominent?: boolean;
}) {
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const startedAt = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, action, pending] = useActionState<WaitlistState, FormData>(joinWaitlistAction, { status: "idle" });

  useEffect(() => {
    startedAt.current = Date.now();
    if (!prominent && window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus({ preventScroll: true });
  }, [prominent]);

  const invalid = !EMAIL_RE.test(email.trim());
  const error =
    touched && invalid ? "Bitte prüfen Sie die E-Mail-Adresse." : state.status === "error" ? state.message : undefined;

  if (state.status === "ok") {
    return (
      <motion.div
        {...FADE}
        role="status"
        className="bg-cream mt-4 flex items-start gap-3 rounded-lg px-5 py-4 text-[0.9375rem]"
      >
        <span className="text-gold-deep mt-0.5" aria-hidden>
          ✓
        </span>
        <span>
          Sie stehen auf der Warteliste. Wird am <strong className="font-medium">{formatShortDate(date)}</strong> etwas
          frei, schreiben wir Ihnen sofort.
        </span>
      </motion.div>
    );
  }

  return (
    <motion.form
      {...FADE}
      action={(fd) => {
        setTouched(true);
        if (invalid) {
          inputRef.current?.focus();
          return;
        }
        fd.set("startedAt", String(startedAt.current));
        action(fd);
      }}
      noValidate
      className={`mt-4 rounded-lg ${prominent ? "border-line border p-4" : "bg-cream/60 p-4"}`}
    >
      <p className="text-[0.9375rem] font-medium">Warteliste für {formatShortDate(date)}</p>
      <p className="text-muted mt-1 text-[0.8125rem]">
        Sagt jemand ab, bekommen Sie eine E-Mail und können direkt buchen.
      </p>
      <input type="hidden" name="serviceId" value={service.id} />
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="name" value={defaultName} />
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <Field
            ref={inputRef}
            name="email"
            label="E-Mail"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="off"
            spellCheck={false}
            value={email}
            onValue={setEmail}
            onBlur={() => email && setTouched(true)}
            error={error}
            valid={touched && !invalid}
          />
        </div>
        <button type="submit" className="btn btn-ghost bg-paper h-14 shrink-0" disabled={pending} aria-busy={pending}>
          {pending ? <Spinner /> : "Benachrichtigen"}
        </button>
      </div>
    </motion.form>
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
    <li className="anim-rise" style={{ "--d": `${0.03 * index}s`, "--rise": "8px" } as React.CSSProperties}>
      <button
        type="button"
        onClick={() => onSelect(s)}
        className="group hover:bg-cream active:bg-sand focus-visible:bg-cream flex w-full items-center justify-between gap-4 rounded-lg px-3 py-3 text-left transition-colors duration-200"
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
    </li>
  );
}

export function TimeGrid({
  slots,
  value,
  onPick,
}: {
  slots: string[];
  value: string | null;
  onPick: (t: string) => void;
}) {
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
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onPick(t)}
                  style={{ "--d": `${Math.min(i * 0.012, 0.2)}s`, "--rise": "6px" } as React.CSSProperties}
                  className={`anim-rise relative h-11 rounded-md text-[0.9375rem] tabular-nums transition-[background-color,color,transform] duration-200 active:scale-[0.94] ${
                    active ? "text-paper" : "bg-cream hover:bg-sand"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="time-pill"
                      className="bg-ink absolute inset-0 rounded-md"
                      transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    />
                  )}
                  <span className="relative">{t}</span>
                </button>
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
        className="text-muted hover:bg-cream hover:text-ink -ml-2 flex size-10 shrink-0 items-center justify-center rounded-md transition-colors"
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
  return <div className="bg-cream text-muted rounded-lg px-5 py-4 text-[0.9375rem]">{children}</div>;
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
      <p className="text-muted mt-3">
        Ihr Termin ist eingetragen.{booking.token ? " Die Bestätigung ist per E-Mail unterwegs." : ""}
      </p>

      <div className="bg-cream mt-6 rounded-lg px-5 py-4 text-left">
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
      <div className="mt-4 flex items-center justify-center gap-5 text-[0.875rem]">
        <a
          href={manageHref(booking)}
          className="text-gold-deep decoration-gold/40 hover:decoration-gold underline underline-offset-4"
        >
          Verschieben oder stornieren
        </a>
        <span className="bg-line h-4 w-px" aria-hidden />
        <button type="button" onClick={onRestart} className="text-muted hover:text-ink underline underline-offset-4">
          Weiteren Termin
        </button>
      </div>

      {booking.demo && (
        <p className="text-muted/80 border-line/70 mt-6 border-t pt-4 text-[0.75rem] leading-relaxed">
          Design-Entwurf: Diese Buchung wurde nicht gespeichert.
        </p>
      )}
    </div>
  );
}

/** Link zur Verwaltung des Termins (im Demo-Modus mit den Daten aus der URL). */
function manageHref(b: BookingResult) {
  if (b.token) return `/termin/verwalten?t=${b.token}`;
  const q = new URLSearchParams({ t: "demo", s: b.serviceId, d: b.date, h: b.time });
  return `/termin/verwalten?${q}`;
}

export function Chevron({ className = "" }: { className?: string }) {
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

export function Spinner() {
  return <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />;
}

export function CalendarIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-[18px]" aria-hidden>
      <rect x="3" y="4.5" width="14" height="12.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3 8.5h14M7 2.5v3M13 2.5v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

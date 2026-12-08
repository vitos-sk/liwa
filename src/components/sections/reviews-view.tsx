"use client";

import { useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { submitReviewAction } from "@/app/actions";
import { Field } from "@/components/booking/field";
import { Spinner } from "@/components/booking/booking-widget";
import { AutoHeight } from "@/components/booking/auto-height";
import { EASE, Reveal } from "@/components/motion";
import { SectionHead } from "@/components/section-head";
import type { ReviewState } from "@/lib/booking-schema";
import { HIGHLIGHTS, type Review } from "@/lib/reviews";

/** Demo: Website-Bewertungen liegen im Browser, bis die Datenbank verbunden ist. */
export const DEMO_REVIEWS_KEY = "liwa-demo-reviews";
export type DemoReview = Review & { email: string; status: "pending" | "approved" | "rejected" };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RATING_WORDS = ["", "Schwach", "Geht so", "Gut", "Sehr gut", "Hervorragend"];

function readDemo(): DemoReview[] {
  try {
    return JSON.parse(localStorage.getItem(DEMO_REVIEWS_KEY) ?? "[]") as DemoReview[];
  } catch {
    return [];
  }
}
let demoCache: string | null = null;
let demoParsed: DemoReview[] = [];
const demoSnapshot = () => {
  const raw = (() => {
    try {
      return localStorage.getItem(DEMO_REVIEWS_KEY);
    } catch {
      return null;
    }
  })();
  if (raw !== demoCache) {
    demoCache = raw;
    demoParsed = readDemo();
  }
  return demoParsed;
};
const demoListeners = new Set<() => void>();
const subscribeDemo = (l: () => void) => {
  demoListeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    demoListeners.delete(l);
    window.removeEventListener("storage", l);
  };
};
const EMPTY: DemoReview[] = [];

type Props = {
  index: string;
  rating: number;
  count: number;
  reviews: Review[];
  googleUrl: string;
  writeGoogleUrl: string;
  connected: boolean;
};

export function ReviewsView({ index, rating, count, reviews, googleUrl, writeGoogleUrl, connected }: Props) {
  const demo = useSyncExternalStore(subscribeDemo, demoSnapshot, () => EMPTY);
  const approvedDemo = demo.filter((r) => r.status === "approved");
  const list = [...approvedDemo, ...reviews.filter((r) => !(approvedDemo.length && r.source === "beispiel"))];
  const [formOpen, setFormOpen] = useState(false);

  return (
    <section id="bewertungen" className="section bg-blush scroll-mt-20 overflow-hidden">
      <div className="container-page">
        <SectionHead index={index} label="Stimmen">
          Was unsere <em>Gäste</em> sagen
        </SectionHead>

        <Reveal delay={0.1} className="mt-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <a href={googleUrl} target="_blank" rel="noopener" className="group flex w-fit items-end gap-4">
            <span className="text-rose font-serif text-[4.5rem] leading-[0.8] tabular-nums sm:text-[5rem]">
              {rating.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </span>
            <span className="text-muted group-hover:text-ink pb-1 text-[0.875rem] transition-colors">
              <Stars value={rating} className="text-gold" />
              <span className="flex items-center gap-1.5">
                <GoogleMark /> {count} Bewertungen auf Google →
              </span>
            </span>
          </a>
          <ul className="flex flex-wrap gap-2" aria-label="Oft gelobt">
            {HIGHLIGHTS.map((h) => (
              <li
                key={h}
                className="border-rose/25 text-ink/80 bg-paper/60 rounded-md border px-3 py-1.5 text-[0.8125rem]"
              >
                {h}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>

      {/* Karten: Handy wischen, Desktop Raster */}
      <ul
        className="mt-10 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto px-4 pb-2 sm:scroll-px-8 sm:px-8 lg:mx-auto lg:grid lg:max-w-[76rem] lg:grid-cols-3 lg:gap-4 lg:overflow-visible [&::-webkit-scrollbar]:hidden"
        aria-label="Bewertungen"
      >
        {list.slice(0, 6).map((r, i) => (
          <li
            key={r.id}
            style={{ "--d": `${(i % 3) * 0.07}s` } as React.CSSProperties}
            className="reveal w-[84vw] shrink-0 snap-start sm:w-[46vw] lg:w-auto"
          >
            <ReviewCard review={r} />
          </li>
        ))}
      </ul>

      <div className="container-page mt-8">
        {!connected && list.every((r) => r.source === "beispiel") && (
          <p className="text-muted mb-6 text-[0.8125rem]">
            Beispielkarten · Die echten Google-Bewertungen erscheinen hier automatisch, sobald der Salon verbunden ist.
          </p>
        )}

        <div className="bg-paper ring-blush-deep/70 overflow-hidden rounded-[var(--radius-card)] ring-1">
          <AutoHeight>
            <AnimatePresence mode="wait" initial={false}>
              {formOpen ? (
                <motion.div
                  key="form"
                  initial={{ opacity: 0, transform: "translate3d(0,8px,0)" }}
                  animate={{ opacity: 1, transform: "translate3d(0,0px,0)", transition: { duration: 0.4, ease: EASE } }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                >
                  <ReviewForm onClose={() => setFormOpen(false)} writeGoogleUrl={writeGoogleUrl} />
                </motion.div>
              ) : (
                <motion.div
                  key="cta"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                  className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
                >
                  <div>
                    <p className="font-serif text-[1.75rem] leading-tight">Waren Sie bei uns?</p>
                    <p className="text-muted mt-1 text-[0.9375rem]">
                      Wir freuen uns über ein paar Worte. Dauert eine Minute.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button type="button" onClick={() => setFormOpen(true)} className="btn btn-primary">
                      Bewertung schreiben
                    </button>
                    <a href={writeGoogleUrl} target="_blank" rel="noopener" className="btn btn-ghost">
                      <GoogleMark /> Auf Google
                    </a>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </AutoHeight>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Karte ───────────────────────── */

const dateFmt = new Intl.DateTimeFormat("de-DE", { month: "long", year: "numeric" });
function whenLabel(when: string | null) {
  if (!when) return null;
  return /^\d{4}-\d{2}-\d{2}/.test(when) ? dateFmt.format(new Date(when)) : when;
}

function ReviewCard({ review: r }: { review: Review }) {
  const [open, setOpen] = useState(false);
  const long = r.text.length > 220;
  return (
    <article className="bg-paper flex h-full flex-col rounded-[var(--radius-card)] p-6">
      <div className="flex items-center justify-between gap-3">
        <Stars value={r.rating} className="text-gold" />
        <SourceBadge source={r.source} url={r.url} />
      </div>
      <p className={`text-ink/90 mt-4 flex-1 leading-relaxed ${open || !long ? "" : "line-clamp-5"}`}>„{r.text}“</p>
      {long && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="text-rose mt-2 self-start py-1 text-[0.875rem] underline underline-offset-4"
        >
          {open ? "Weniger" : "Weiterlesen"}
        </button>
      )}
      <div className="border-line/70 mt-5 flex items-center gap-3 border-t pt-4">
        <span
          className="bg-blush text-rose flex size-9 shrink-0 items-center justify-center rounded-full font-serif text-[1.125rem]"
          aria-hidden
        >
          {r.author.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[0.9375rem] font-medium">{r.author}</p>
          {whenLabel(r.when) && <p className="text-muted text-[0.8125rem]">{whenLabel(r.when)}</p>}
        </div>
      </div>
    </article>
  );
}

function SourceBadge({ source, url }: { source: Review["source"]; url?: string }) {
  if (source === "google") {
    const inner = (
      <>
        <GoogleMark /> Google
      </>
    );
    return url ? (
      <a
        href={url}
        target="_blank"
        rel="noopener"
        className="text-muted hover:text-ink flex items-center gap-1.5 text-[0.75rem]"
      >
        {inner}
      </a>
    ) : (
      <span className="text-muted flex items-center gap-1.5 text-[0.75rem]">{inner}</span>
    );
  }
  return (
    <span className="bg-blush text-rose rounded-md px-2 py-0.5 text-[0.6875rem] tracking-[0.08em] uppercase">
      {source === "website" ? "Website" : "Beispiel"}
    </span>
  );
}

export function Stars({ value, className = "" }: { value: number; className?: string }) {
  const full = Math.round(value);
  return (
    <span
      className={`flex gap-0.5 ${className}`}
      role="img"
      aria-label={`${value.toLocaleString("de-DE")} von 5 Sternen`}
    >
      {Array.from({ length: 5 }, (_, i) => (
        <StarIcon key={i} filled={i < full} />
      ))}
    </span>
  );
}

function StarIcon({ filled, className = "size-4" }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden>
      <path
        d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.7L10 14.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
        opacity={filled ? 1 : 0.45}
      />
    </svg>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" className="size-3.5 shrink-0" aria-hidden>
      <path
        fill="#4285F4"
        d="M17.6 9.2c0-.6-.1-1.2-.2-1.7H9v3.3h4.8a4.1 4.1 0 01-1.8 2.7v2.2h2.9c1.7-1.6 2.7-3.9 2.7-6.5z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.5-1.8.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H.9v2.3A9 9 0 009 18z"
      />
      <path fill="#FBBC05" d="M3.9 10.7a5.4 5.4 0 010-3.4V5H.9a9 9 0 000 8l3-2.3z" />
      <path fill="#EA4335" d="M9 3.6c1.3 0 2.5.5 3.5 1.4l2.6-2.6A9 9 0 00.9 5l3 2.3C4.6 5.2 6.6 3.6 9 3.6z" />
    </svg>
  );
}

/* ───────────────────────── Formular ───────────────────────── */

function ReviewForm({ onClose, writeGoogleUrl }: { onClose: () => void; writeGoogleUrl: string }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [text, setText] = useState("");
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const startedAt = useRef(0);
  const starsRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const [state, action, pending] = useActionState<ReviewState, FormData>(
    async (prev, fd) => {
      const r = await submitReviewAction(prev, fd);
      if (r.status === "ok" && r.demo) {
        // Demo: Bewertung im Browser ablegen, die Demo-Verwaltung kann sie freigeben.
        try {
          const list = readDemo();
          list.unshift({
            id: Math.random().toString(36).slice(2, 10),
            author: name.trim(),
            email: email.trim(),
            rating,
            text: text.trim(),
            when: new Date().toISOString(),
            source: "website",
            status: "pending",
          });
          localStorage.setItem(DEMO_REVIEWS_KEY, JSON.stringify(list.slice(0, 50)));
          demoListeners.forEach((l) => l());
        } catch {}
      }
      return r;
    },
    { status: "idle" },
  );

  useEffect(() => {
    startedAt.current = Date.now();
    starsRef.current?.querySelector<HTMLElement>("[role=radio]")?.focus({ preventScroll: true });
  }, []);

  const errors = {
    rating: rating ? undefined : "Bitte Sterne wählen.",
    name: name.trim().length >= 2 ? undefined : "Bitte Ihren Namen angeben.",
    email: EMAIL_RE.test(email.trim()) ? undefined : "Bitte eine gültige E-Mail angeben.",
    text: text.trim().length >= 10 ? undefined : "Ein, zwei Sätze reichen, mindestens 10 Zeichen.",
  };
  const srv = state.status === "error" ? state.fieldErrors : undefined;
  const err = (k: keyof typeof errors) => (touched[k] ? errors[k] : undefined) ?? srv?.[k];

  if (state.status === "ok") {
    return (
      <div className="p-6 text-center sm:p-10" role="status">
        <svg viewBox="0 0 56 56" className="mx-auto size-14" aria-hidden>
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
            stroke="#a86e5e"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.45, delay: 0.5, ease: EASE }}
          />
        </svg>
        <p className="mt-5 font-serif text-[2rem] leading-none">Danke, {name.trim().split(/\s+/)[0]}!</p>
        <p className="text-muted mx-auto mt-3 max-w-[28rem]">
          Ihre Bewertung erscheint nach kurzer Prüfung durch das Team.
          {state.demo && " (Demo: in der Verwaltung unter „Bewertungen“ freigeben.)"}
        </p>
        {state.rating >= 4 && (
          <div className="bg-cream mx-auto mt-6 max-w-[28rem] rounded-lg p-5">
            <p className="text-[0.9375rem]">Teilen Sie Ihre Erfahrung auch auf Google? Das hilft uns sehr.</p>
            <a href={writeGoogleUrl} target="_blank" rel="noopener" className="btn btn-primary mt-4 w-full">
              <GoogleMark /> Auf Google bewerten ↗
            </a>
          </div>
        )}
        <button
          type="button"
          onClick={onClose}
          className="text-muted hover:text-ink mt-6 py-2 text-[0.875rem] underline underline-offset-4"
        >
          Schließen
        </button>
      </div>
    );
  }

  const shown = hover || rating;

  return (
    <form
      noValidate
      className="p-6 sm:p-8"
      action={(fd) => {
        setTouched({ rating: true, name: true, email: true, text: true });
        if (errors.rating) return starsRef.current?.querySelector<HTMLElement>("[role=radio]")?.focus();
        if (errors.name) return nameRef.current?.focus();
        if (errors.email) return emailRef.current?.focus();
        if (errors.text) return textRef.current?.focus();
        fd.set("rating", String(rating));
        fd.set("startedAt", String(startedAt.current));
        action(fd);
      }}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-serif text-[1.75rem] leading-tight">Ihre Bewertung</p>
          <p className="text-muted mt-1 text-[0.875rem]">Ihre E-Mail wird nicht veröffentlicht.</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Formular schließen"
          className="text-muted hover:bg-cream hover:text-ink -mr-2 flex size-10 shrink-0 items-center justify-center rounded-md transition-colors"
        >
          <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* Sterne als echte Radiogruppe: Pfeiltasten, Hover-Vorschau, große Trefferflächen */}
      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div
          ref={starsRef}
          role="radiogroup"
          aria-label="Sterne"
          aria-invalid={Boolean(err("rating"))}
          className="flex"
          onMouseLeave={() => setHover(0)}
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            e.preventDefault();
            const n = Math.min(5, Math.max(1, (rating || 0) + (e.key === "ArrowRight" ? 1 : -1)));
            setRating(n);
            starsRef.current?.querySelectorAll<HTMLElement>("[role=radio]")[n - 1]?.focus();
          }}
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <motion.button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} ${n === 1 ? "Stern" : "Sterne"}: ${RATING_WORDS[n]}`}
              tabIndex={rating ? (rating === n ? 0 : -1) : n === 1 ? 0 : -1}
              onClick={() => {
                setRating(n);
                setTouched((t) => ({ ...t, rating: true }));
              }}
              onMouseEnter={() => setHover(n)}
              className={`flex size-11 items-center justify-center transition-[color,transform] active:scale-[0.85] ${n <= shown ? "text-gold" : "text-line"}`}
            >
              <motion.span
                animate={
                  n <= shown ? { transform: ["scale(1)", "scale(1.18)", "scale(1)"] } : { transform: "scale(1)" }
                }
                transition={{ duration: 0.3 }}
              >
                <StarIcon filled={n <= shown} className="size-7" />
              </motion.span>
            </motion.button>
          ))}
        </div>
        <span className={`text-[0.9375rem] ${shown ? "text-ink" : "text-muted"}`} aria-hidden>
          {shown ? RATING_WORDS[shown] : "Tippen zum Bewerten"}
        </span>
      </div>
      {err("rating") && <p className="mt-1 text-[0.8125rem] text-[#a3392c]">{err("rating")}</p>}

      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Field
          ref={nameRef}
          fieldId="rv-name"
          name="name"
          label="Ihr Vorname"
          autoComplete="given-name"
          autoCapitalize="words"
          maxLength={60}
          value={name}
          onValue={setName}
          onBlur={() => setTouched((t) => ({ ...t, name: true }))}
          error={err("name")}
          valid={touched.name && !errors.name}
          hint="Wird so angezeigt"
        />
        <Field
          ref={emailRef}
          fieldId="rv-email"
          name="email"
          label="E-Mail"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={120}
          value={email}
          onValue={setEmail}
          onBlur={() => email && setTouched((t) => ({ ...t, email: true }))}
          error={err("email")}
          valid={touched.email && !errors.email}
          hint="Nur für Rückfragen, nicht öffentlich"
        />
      </div>

      <div className="mt-3">
        <div className="relative">
          <textarea
            ref={textRef}
            id="rv-text"
            name="text"
            rows={5}
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => text && setTouched((t) => ({ ...t, text: true }))}
            placeholder=" "
            aria-invalid={err("text") ? true : undefined}
            aria-describedby="rv-text-meta"
            className={`peer w-full resize-none rounded-md px-4 pt-7 pb-3 text-[1rem] leading-relaxed transition-[box-shadow,background-color] duration-200 outline-none ${
              err("text")
                ? "bg-[#fbf1ef] shadow-[inset_0_0_0_1.5px_#b4483a]"
                : "bg-cream focus:bg-paper hover:bg-sand/60 focus:shadow-[inset_0_0_0_1.5px_var(--color-gold)]"
            }`}
          />
          <label
            htmlFor="rv-text"
            className="text-muted pointer-events-none absolute top-4 left-4 text-[1rem] transition-all duration-200 peer-focus:top-2.5 peer-focus:text-[0.75rem] peer-[:not(:placeholder-shown)]:top-2.5 peer-[:not(:placeholder-shown)]:text-[0.75rem]"
          >
            Wie war Ihr Besuch?
          </label>
        </div>
        <div id="rv-text-meta" className="mt-1.5 flex justify-between gap-4 text-[0.8125rem]">
          <span className={err("text") ? "text-[#a3392c]" : "text-muted"}>
            {err("text") ?? "Was hat Ihnen gefallen?"}
          </span>
          <span className="text-muted tabular-nums">{text.length}/1000</span>
        </div>
      </div>

      {state.status === "error" && !state.fieldErrors && (
        <p role="alert" className="mt-4 rounded-md bg-[#fbf1ef] px-4 py-3 text-[0.875rem] text-[#a3392c]">
          {state.message}
        </p>
      )}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted text-[0.75rem] leading-relaxed">
          Mit dem Absenden stimmen Sie der Veröffentlichung von Vorname, Sternen und Text zu ·{" "}
          <a href="/datenschutz" className="hover:text-ink underline underline-offset-2">
            Datenschutz
          </a>
        </p>
        <button type="submit" className="btn btn-primary shrink-0" disabled={pending} aria-busy={pending}>
          {pending ? (
            <>
              <Spinner /> Wird gesendet …
            </>
          ) : (
            "Bewertung senden"
          )}
        </button>
      </div>
    </form>
  );
}

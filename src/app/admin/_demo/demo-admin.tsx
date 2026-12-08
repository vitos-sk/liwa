"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "@/components/toast";
import { RichText } from "@/components/rich-text";
import { PHOTO_LIBRARY } from "@/lib/photos";
import { SERVICE_GROUPS, applyOverrides, getService } from "@/lib/services";
import { SALON } from "@/lib/site";
import { addDays, formatLongDate, fromMinutes, toBerlin, toMinutes } from "@/lib/time";
import { inputCls, labelCls } from "../_components/styles";
import {
  DEMO_PASSWORD,
  DEMO_USER,
  demoSignIn,
  demoSignOut,
  demoSignedIn,
  mergeSiteBookings,
  newId,
  resetDemo,
  update,
  useDemo,
  type DemoBooking,
  type DemoPost,
  type DemoState,
} from "./store";

const TIMES = Array.from({ length: 18 }, (_, i) => fromMinutes(9 * 60 + i * 30));
const today = () => toBerlin(new Date()).date;
const btnSm = "btn btn-primary btn-sm";
const linkBtn = "text-muted hover:bg-cream hover:text-ink rounded-md px-3 py-2 text-[0.8125rem] transition-colors";

/* ───────────────────────── Rahmen ───────────────────────── */

/** Prüft die Demo-Anmeldung und zeigt den Demo-Hinweis. */
function DemoShell({ children }: { children: (s: DemoState) => React.ReactNode }) {
  const router = useRouter();
  const state = useDemo();
  const [ok, setOk] = useState<boolean | null>(null);

  useEffect(() => {
    const signed = demoSignedIn();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Sitzung liegt im Browser
    setOk(signed);
    if (!signed) router.replace("/admin/login");
    else mergeSiteBookings();
  }, [router]);

  if (!ok || !state) {
    return (
      <div className="flex flex-col gap-4 pt-4" aria-busy="true">
        <div className="bg-paper h-12 w-56 animate-pulse rounded-md" />
        <div className="bg-paper h-40 animate-pulse rounded-lg" />
      </div>
    );
  }

  return (
    <>
      <div className="bg-blush text-ink mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md px-4 py-3 text-[0.875rem]">
        <span className="bg-rose size-1.5 rounded-full" aria-hidden />
        <span className="flex-1">
          <strong className="font-medium">Demo-Verwaltung.</strong> Alles funktioniert, Änderungen bleiben in diesem
          Browser. Online-Buchungen von der Website erscheinen hier.
        </span>
        <button
          type="button"
          className="text-rose underline underline-offset-4"
          onClick={() => {
            if (window.confirm("Demo auf Startdaten zurücksetzen?")) {
              resetDemo();
              toast({ title: "Demo zurückgesetzt" });
            }
          }}
        >
          Zurücksetzen
        </button>
      </div>
      {children(state)}
    </>
  );
}

function Title({ title, sub, aside }: { title: React.ReactNode; sub?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[clamp(2.25rem,1.6rem+2.5vw,3.5rem)] leading-none">{title}</h1>
        {sub && <p className="text-muted mt-3 max-w-[36rem] text-[0.9375rem]">{sub}</p>}
      </div>
      {aside}
    </div>
  );
}

const field = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

/* ───────────────────────── Anmelden ───────────────────────── */

export function DemoLogin() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  return (
    <div className="mx-auto max-w-[24rem] pt-10">
      <h1 className="text-h2">Anmelden</h1>
      <p className="text-muted mt-4">Termine, Preise, Neuigkeiten: alles an einem Ort.</p>
      <div className="bg-blush mt-8 rounded-md px-4 py-3 text-[0.875rem]">
        Demo-Zugang: Benutzer <strong className="font-medium">{DEMO_USER}</strong> · Passwort{" "}
        <strong className="font-medium">{DEMO_PASSWORD}</strong>
      </div>
      <form
        className="mt-6 flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          if (demoSignIn(field(fd, "user"), String(fd.get("password") ?? ""))) router.replace("/admin");
          else setError("Benutzer oder Passwort stimmt nicht.");
        }}
      >
        <label className="text-muted text-[0.8125rem]" htmlFor="user">
          Benutzer
        </label>
        <input
          id="user"
          name="user"
          defaultValue={DEMO_USER}
          autoComplete="username"
          className="bg-paper -mt-1 h-14 rounded-md px-4 outline-none focus:shadow-[inset_0_0_0_1.5px_var(--color-gold)]"
        />
        <label className="text-muted mt-2 text-[0.8125rem]" htmlFor="password">
          Passwort
        </label>
        <div className="relative -mt-1">
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            autoFocus
            aria-invalid={Boolean(error)}
            className="bg-paper h-14 w-full rounded-md pr-24 pl-4 outline-none focus:shadow-[inset_0_0_0_1.5px_var(--color-gold)]"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-pressed={show}
            className="text-muted hover:text-ink absolute top-1/2 right-2 -translate-y-1/2 rounded-md px-3 py-2 text-[0.8125rem]"
          >
            {show ? "Verbergen" : "Anzeigen"}
          </button>
        </div>
        <button type="submit" className="btn btn-primary mt-3">
          Anmelden
        </button>
        {error && (
          <p role="alert" className="rounded-md bg-[#fbf1ef] px-4 py-3 text-[0.875rem] text-[#a3392c]">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}

/* ───────────────────────── Termine ───────────────────────── */

export function DemoBookings() {
  const router = useRouter();
  return (
    <DemoShell>
      {(s) => {
        const t = today();
        const until = addDays(t, 21);
        const rows = s.bookings
          .filter((b) => b.date >= t && b.date < until)
          .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
        const active = rows.filter((b) => b.status !== "cancelled");
        const byDay = new Map<string, DemoBooking[]>();
        rows.forEach((b) => byDay.set(b.date, [...(byDay.get(b.date) ?? []), b]));
        const closures = s.closures.filter((c) => c.to >= t).sort((a, b) => a.from.localeCompare(b.from));

        return (
          <div className="flex flex-col gap-16">
            <section>
              <Title
                title="Hallo, LIWA-Team"
                sub={formatLongDate(t)}
                aside={
                  <button
                    className="text-muted hover:text-ink text-[0.875rem] underline underline-offset-4"
                    onClick={() => {
                      demoSignOut();
                      router.replace("/admin/login");
                    }}
                  >
                    Abmelden
                  </button>
                }
              />
              <dl className="mt-8 grid grid-cols-3 gap-3">
                <Stat label="Heute" value={active.filter((b) => b.date === t).length} />
                <Stat label="7 Tage" value={active.filter((b) => b.date < addDays(t, 7)).length} />
                <Stat label="21 Tage" value={active.length} />
              </dl>
            </section>

            <section>
              <details className="bg-paper group rounded-lg">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 [&::-webkit-details-marker]:hidden">
                  <span>
                    <span className="font-serif text-[1.5rem]">Termin eintragen</span>
                    <span className="text-muted block text-[0.875rem]">
                      Telefonisch oder im Salon vereinbart: blockiert die Zeit auch online.
                    </span>
                  </span>
                  <span
                    className="bg-cream flex size-9 shrink-0 items-center justify-center rounded-md text-[1.25rem] transition-transform group-open:rotate-45"
                    aria-hidden
                  >
                    +
                  </span>
                </summary>
                <form
                  className="grid gap-3 px-5 pb-5 sm:grid-cols-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData(e.currentTarget);
                    const svc = getService(field(fd, "serviceId"))!;
                    const name = field(fd, "name");
                    if (name.length < 2) return toast({ title: "Bitte einen Namen angeben" });
                    update((st) => ({
                      ...st,
                      bookings: [
                        ...st.bookings,
                        {
                          id: newId(),
                          serviceId: svc.id,
                          serviceName: svc.name,
                          date: field(fd, "date"),
                          time: field(fd, "time"),
                          durationMin: svc.durationMin,
                          name,
                          phone: field(fd, "phone") || "telefonisch",
                          status: "confirmed",
                          source: "salon",
                        },
                      ],
                    }));
                    e.currentTarget.reset();
                    toast({ title: `${name} eingetragen` });
                  }}
                >
                  <label className={labelCls}>
                    Leistung
                    <select name="serviceId" className={inputCls}>
                      {SERVICE_GROUPS.map((g) => (
                        <optgroup key={g.title} label={g.title}>
                          {g.services.map((sv) => (
                            <option key={sv.id} value={sv.id}>
                              {sv.name} ({sv.durationMin} Min.)
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className={labelCls}>
                      Tag
                      <input type="date" name="date" required min={t} defaultValue={t} className={inputCls} />
                    </label>
                    <label className={labelCls}>
                      Uhrzeit
                      <select name="time" className={inputCls}>
                        {TIMES.map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label className={labelCls}>
                    Name
                    <input name="name" required minLength={2} maxLength={80} className={inputCls} />
                  </label>
                  <label className={labelCls}>
                    Telefon (optional)
                    <input name="phone" type="tel" maxLength={30} className={inputCls} />
                  </label>
                  <div className="sm:col-span-2">
                    <button className={btnSm}>Eintragen</button>
                  </div>
                </form>
              </details>
            </section>

            <section>
              <h2 className="font-serif text-[1.75rem]">Kommende Termine</h2>
              {byDay.size === 0 && <p className="bg-paper text-muted mt-6 rounded-lg p-6">Keine Termine.</p>}
              <div className="mt-6 flex flex-col gap-8">
                {[...byDay.entries()].map(([day, list]) => (
                  <div key={day}>
                    <h3 className="eyebrow">
                      {day === t ? "Heute" : day === addDays(t, 1) ? "Morgen" : formatLongDate(day)}
                      <span className="text-muted/70 ml-2 normal-case">
                        · {list.filter((b) => b.status !== "cancelled").length}
                      </span>
                    </h3>
                    <ul className="bg-paper mt-3 overflow-hidden rounded-lg">
                      {list.map((b) => {
                        const cancelled = b.status === "cancelled";
                        return (
                          <li
                            key={b.id}
                            className={`border-line flex items-center gap-4 border-b px-4 py-4 last:border-0 sm:px-5 ${cancelled ? "opacity-50" : ""}`}
                          >
                            <div className="w-16 shrink-0 tabular-nums sm:w-20">
                              <p className={`font-medium ${cancelled ? "line-through" : ""}`}>{b.time}</p>
                              <p className="text-muted text-[0.8125rem]">
                                bis {fromMinutes(toMinutes(b.time) + b.durationMin)}
                              </p>
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-medium">
                                {b.name}
                                {b.rescheduled && !cancelled && <Badge tone="rose">verschoben</Badge>}
                                {b.source === "salon" && <Badge>im Salon</Badge>}
                              </p>
                              <p className="text-muted truncate text-[0.875rem]">
                                {b.serviceName} ·{" "}
                                <a href={`tel:${b.phone.replace(/[^+0-9]/g, "")}`} className="text-ink hover:underline">
                                  {b.phone}
                                </a>
                              </p>
                            </div>
                            <button
                              className={linkBtn}
                              onClick={() => {
                                if (!cancelled && !window.confirm(`Termin von ${b.name} stornieren?`)) return;
                                update((st) => ({
                                  ...st,
                                  bookings: st.bookings.map((x) =>
                                    x.id === b.id ? { ...x, status: cancelled ? "confirmed" : "cancelled" } : x,
                                  ),
                                  // Storno: Warteliste für diesen Tag wird benachrichtigt
                                  waitlist: cancelled
                                    ? st.waitlist
                                    : st.waitlist.map((w) => (w.date === b.date ? { ...w, notified: true } : w)),
                                }));
                                const waiting = s.waitlist.filter((w) => w.date === b.date && !w.notified).length;
                                toast({
                                  title: cancelled ? "Termin wiederhergestellt" : "Termin storniert",
                                  detail:
                                    !cancelled && waiting
                                      ? `${waiting} Person(en) auf der Warteliste benachrichtigt`
                                      : undefined,
                                });
                              }}
                            >
                              {cancelled ? "Wiederherstellen" : "Stornieren"}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h2 className="font-serif text-[1.75rem]">Geschlossen</h2>
              <p className="text-muted mt-1 text-[0.875rem]">
                Urlaub, Feiertage, Fortbildung. An diesen Tagen ist online nichts buchbar.
              </p>
              <form
                className="bg-paper mt-6 grid gap-3 rounded-lg p-5 sm:grid-cols-[1fr_1fr_1.5fr_auto] sm:items-end"
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  const [a, b] = [field(fd, "from"), field(fd, "to")].sort();
                  if (!a || !b) return;
                  update((st) => ({
                    ...st,
                    closures: [...st.closures, { id: newId(), from: a, to: b, reason: field(fd, "reason") || null }],
                  }));
                  e.currentTarget.reset();
                  toast({ title: "Geschlossen eingetragen" });
                }}
              >
                <label className={labelCls}>
                  Von
                  <input type="date" name="from" required min={t} className={inputCls} />
                </label>
                <label className={labelCls}>
                  Bis
                  <input type="date" name="to" required min={t} className={inputCls} />
                </label>
                <label className={labelCls}>
                  Grund (optional)
                  <input name="reason" maxLength={80} className={inputCls} />
                </label>
                <button className={btnSm}>Schließen</button>
              </form>
              {closures.length > 0 && (
                <ul className="bg-paper mt-4 overflow-hidden rounded-lg">
                  {closures.map((c) => (
                    <li
                      key={c.id}
                      className="border-line flex items-center justify-between gap-4 border-b px-5 py-4 last:border-0"
                    >
                      <div>
                        <p className="font-medium">
                          {c.from === c.to
                            ? formatLongDate(c.from)
                            : `${formatLongDate(c.from)} – ${formatLongDate(c.to)}`}
                        </p>
                        {c.reason && <p className="text-muted text-[0.875rem]">{c.reason}</p>}
                      </div>
                      <button
                        className={linkBtn}
                        onClick={() => {
                          update((st) => ({ ...st, closures: st.closures.filter((x) => x.id !== c.id) }));
                          toast({ title: "Entfernt" });
                        }}
                      >
                        Entfernen
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        );
      }}
    </DemoShell>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-paper rounded-lg px-4 py-4 sm:px-5">
      <dt className="text-muted text-[0.8125rem]">{label}</dt>
      <dd className="mt-1 font-serif text-[2.25rem] leading-none tabular-nums">{value}</dd>
    </div>
  );
}

function Badge({ children, tone }: { children: React.ReactNode; tone?: "rose" }) {
  return (
    <span
      className={`ml-2 rounded-md px-2 py-0.5 text-[0.6875rem] font-normal ${tone === "rose" ? "bg-blush text-rose" : "bg-cream text-muted"}`}
    >
      {children}
    </span>
  );
}

/* ───────────────────────── Warteliste ───────────────────────── */

export function DemoWaitlist() {
  return (
    <DemoShell>
      {(s) => {
        const rows = s.waitlist.filter((w) => w.date >= today()).sort((a, b) => a.date.localeCompare(b.date));
        const open = rows.filter((r) => !r.notified).length;
        return (
          <div>
            <Title
              title="Warteliste"
              sub="Wer hier steht, bekommt automatisch eine E-Mail, sobald an seinem Wunschtag durch eine Absage etwas frei wird."
            />
            <p className="text-muted mt-8 text-[0.875rem]">
              {open} wartend · {rows.length - open} benachrichtigt
            </p>
            {rows.length === 0 ? (
              <p className="bg-paper text-muted mt-4 rounded-lg p-6">Niemand auf der Warteliste.</p>
            ) : (
              <ul className="bg-paper mt-4 overflow-hidden rounded-lg">
                {rows.map((r) => (
                  <li key={r.id} className="border-line flex items-center gap-4 border-b px-5 py-4 last:border-0">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        {formatLongDate(r.date)} · {getService(r.serviceId)?.name ?? r.serviceId}
                      </p>
                      <p className="text-muted truncate text-[0.875rem]">
                        {r.name ? `${r.name} · ` : ""}
                        {r.email}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2.5 py-1 text-[0.75rem] ${r.notified ? "bg-emerald-50 text-emerald-800" : "bg-cream text-muted"}`}
                    >
                      {r.notified ? "benachrichtigt" : "wartet"}
                    </span>
                    <button
                      className={linkBtn}
                      onClick={() => update((st) => ({ ...st, waitlist: st.waitlist.filter((x) => x.id !== r.id) }))}
                    >
                      Entfernen
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      }}
    </DemoShell>
  );
}

/* ───────────────────────── Leistungen ───────────────────────── */

export function DemoServices() {
  return (
    <DemoShell>
      {(s) => (
        <div>
          <Title
            title="Leistungen & Preise"
            sub="In der freigeschalteten Version sind Änderungen sofort auf der Website und im Online-Termin sichtbar."
          />
          <div className="mt-10 flex flex-col gap-10">
            {SERVICE_GROUPS.map((g) => (
              <section key={g.title}>
                <h2 className="eyebrow">{g.title}</h2>
                <ul className="mt-3 flex flex-col gap-2">
                  {g.services.map((sv) => {
                    const o = s.overrides.find((x) => x.service_id === sv.id);
                    return (
                      <li key={sv.id} className={`bg-paper rounded-lg p-4 sm:p-5 ${o?.hidden ? "opacity-60" : ""}`}>
                        <form
                          className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1.4fr_1fr_1fr]"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const fd = new FormData(e.currentTarget);
                            const price = field(fd, "price");
                            const dur = field(fd, "duration");
                            const next = {
                              service_id: sv.id,
                              price_from: price === "" ? null : Math.max(0, Math.round(Number(price))),
                              duration_min: dur === "" ? null : Math.max(10, Math.round(Number(dur) / 5) * 5),
                              bookable: fd.get("bookable") ? true : false,
                              hidden: Boolean(fd.get("hidden")),
                            };
                            update((st) => ({
                              ...st,
                              overrides: [...st.overrides.filter((x) => x.service_id !== sv.id), next],
                            }));
                            toast({ title: `${sv.name} gespeichert` });
                          }}
                        >
                          <div className="col-span-2 sm:col-span-1">
                            <p className="font-medium">
                              {sv.name}
                              {o && <Badge tone="rose">angepasst</Badge>}
                            </p>
                            {sv.detail && <p className="text-muted text-[0.8125rem]">{sv.detail}</p>}
                          </div>
                          <label className="text-muted text-[0.8125rem]">
                            Preis ab (€)
                            <input
                              name="price"
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={10000}
                              defaultValue={o?.price_from ?? sv.priceFrom ?? ""}
                              placeholder="auf Anfrage"
                              className={inputCls}
                            />
                          </label>
                          <label className="text-muted text-[0.8125rem]">
                            Dauer (Min.)
                            <input
                              name="duration"
                              type="number"
                              inputMode="numeric"
                              min={10}
                              max={600}
                              step={5}
                              defaultValue={o?.duration_min ?? sv.durationMin}
                              className={inputCls}
                            />
                          </label>
                          <div className="col-span-2 flex flex-wrap items-center gap-x-5 gap-y-2 sm:col-span-3">
                            <Toggle
                              name="bookable"
                              label="Online buchbar"
                              defaultChecked={o?.bookable ?? sv.bookable}
                            />
                            <Toggle name="hidden" label="Ausblenden" defaultChecked={o?.hidden ?? false} />
                            <span className="flex-1" />
                            {o && (
                              <button
                                type="button"
                                className="text-muted hover:text-ink text-[0.8125rem] underline underline-offset-4"
                                onClick={() => {
                                  update((st) => ({
                                    ...st,
                                    overrides: st.overrides.filter((x) => x.service_id !== sv.id),
                                  }));
                                  toast({ title: "Auf Standard zurückgesetzt" });
                                }}
                              >
                                Standard
                              </button>
                            )}
                            <button className={btnSm}>Speichern</button>
                          </div>
                        </form>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
          <PricePreview overrides={s.overrides} />
        </div>
      )}
    </DemoShell>
  );
}

/** Vorschau: So sähe die Preisliste auf der Website aus. */
function PricePreview({ overrides }: { overrides: DemoState["overrides"] }) {
  const groups = useMemo(() => applyOverrides(overrides), [overrides]);
  return (
    <section className="border-line mt-14 border-t pt-10">
      <h2 className="font-serif text-[1.75rem]">Vorschau Preisliste</h2>
      <div className="bg-paper mt-5 grid gap-8 rounded-lg p-6 sm:grid-cols-2">
        {groups.map((g) => (
          <div key={g.title}>
            <p className="eyebrow">{g.title}</p>
            <ul className="mt-2">
              {g.services.map((sv) => (
                <li key={sv.id} className="border-line flex justify-between gap-4 border-b py-2.5 last:border-0">
                  <span className="font-serif text-[1.25rem]">{sv.name}</span>
                  <span className="text-muted tabular-nums">
                    {sv.priceFrom === null ? "auf Anfrage" : `ab ${sv.priceFrom} €`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function Toggle({ name, label, defaultChecked }: { name: string; label: string; defaultChecked: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 py-1 text-[0.9375rem] select-none">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span
        aria-hidden
        className="bg-sand peer-checked:bg-ink peer-focus-visible:outline-gold-deep relative h-6 w-10 rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-4"
      />
      {label}
    </label>
  );
}

/* ───────────────────────── Aktuelles ───────────────────────── */

const fmtDate = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso)) : "";

export function DemoPosts() {
  return (
    <DemoShell>
      {(s) => (
        <div>
          <Title
            title="Aktuelles"
            sub="Neuigkeiten, Angebote, Urlaubszeiten. Veröffentlichte Beiträge erscheinen auf der Startseite und unter /aktuelles."
            aside={
              <Link href="/admin/aktuelles/neu" className={btnSm}>
                + Neuer Beitrag
              </Link>
            }
          />
          {s.posts.length === 0 ? (
            <p className="bg-paper text-muted mt-10 rounded-lg p-8 text-center">Noch keine Beiträge.</p>
          ) : (
            <ul className="bg-paper mt-10 overflow-hidden rounded-lg">
              {[...s.posts]
                .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
                .map((p) => (
                  <li key={p.id} className="border-line border-b last:border-0">
                    <Link
                      href={`/admin/aktuelles/${p.id}`}
                      className="hover:bg-cream/60 flex items-center gap-4 px-5 py-4 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{p.title}</p>
                        <p className="text-muted truncate text-[0.8125rem]">
                          /aktuelles/{p.slug} ·{" "}
                          {p.published
                            ? `veröffentlicht ${fmtDate(p.publishedAt)}`
                            : `Entwurf, bearbeitet ${fmtDate(p.updatedAt)}`}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-md px-2.5 py-1 text-[0.75rem] ${p.published ? "bg-emerald-50 text-emerald-800" : "bg-cream text-muted"}`}
                      >
                        {p.published ? "online" : "Entwurf"}
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          )}
        </div>
      )}
    </DemoShell>
  );
}

const slugify = (t: string) =>
  t
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "beitrag";

export function DemoPostEditor({ id }: { id: string }) {
  const router = useRouter();
  const [preview, setPreview] = useState(false);
  const paperInput = inputCls.replace("bg-cream", "bg-paper");

  return (
    <DemoShell>
      {(s) => {
        const post: DemoPost | undefined = id === "neu" ? undefined : s.posts.find((p) => p.id === id);
        if (id !== "neu" && !post) {
          return (
            <p>
              Beitrag nicht gefunden. <Link href="/admin/aktuelles">Zurück</Link>
            </p>
          );
        }
        return (
          <div>
            <Link href="/admin/aktuelles" className="text-muted hover:text-ink text-[0.875rem]">
              ← Alle Beiträge
            </Link>
            <h1 className="mt-4 text-[clamp(2rem,1.6rem+2vw,3rem)] leading-none">
              {post ? "Beitrag bearbeiten" : "Neuer Beitrag"}
            </h1>
            <form
              key={post?.id ?? "neu"}
              className="mt-8 flex flex-col gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const title = field(fd, "title");
                if (title.length < 2) return toast({ title: "Bitte einen Titel angeben" });
                const published = Boolean(fd.get("published"));
                const now = new Date().toISOString();
                const next: DemoPost = {
                  id: post?.id ?? newId(),
                  title,
                  slug: slugify(field(fd, "slug") || title),
                  excerpt: field(fd, "excerpt"),
                  body: String(fd.get("body") ?? ""),
                  cover: field(fd, "cover") || null,
                  published,
                  publishedAt: published ? (post?.publishedAt ?? now) : (post?.publishedAt ?? null),
                  updatedAt: now,
                };
                update((st) => ({ ...st, posts: [...st.posts.filter((p) => p.id !== next.id), next] }));
                toast({ title: published ? "Gespeichert & veröffentlicht" : "Entwurf gespeichert" });
                if (!post) router.replace(`/admin/aktuelles/${next.id}`);
              }}
            >
              <label className={labelCls}>
                Titel
                <input
                  name="title"
                  required
                  maxLength={140}
                  defaultValue={post?.title}
                  className={`${paperInput} h-14 font-serif text-[1.5rem]`}
                />
              </label>
              <label className={labelCls}>
                Kurztext (max. 300 Zeichen)
                <textarea
                  name="excerpt"
                  maxLength={300}
                  rows={2}
                  defaultValue={post?.excerpt}
                  className={`${paperInput} h-auto py-3`}
                />
              </label>
              <div>
                <div className="flex items-end justify-between gap-4">
                  <span className={labelCls}>
                    Text
                    <span className="text-muted/80 block text-[0.75rem]">
                      Leerzeile = Absatz · „## “ = Zwischenüberschrift · „- “ = Aufzählung
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreview((v) => !v)}
                    className="text-muted hover:text-ink text-[0.8125rem] underline underline-offset-4"
                  >
                    {preview ? "Bearbeiten" : "Vorschau"}
                  </button>
                </div>
                <textarea
                  name="body"
                  rows={12}
                  defaultValue={post?.body}
                  className={`${paperInput} h-auto py-3 leading-relaxed ${preview ? "hidden" : ""}`}
                  onInput={(e) => (e.currentTarget.dataset.v = e.currentTarget.value)}
                />
                {preview && (
                  <div className="bg-paper mt-1.5 space-y-3 rounded-md p-5 [&_h2]:mt-6 [&_h2]:font-serif [&_h2]:text-[1.5rem] [&_ul]:list-disc [&_ul]:pl-5">
                    <BodyPreview />
                  </div>
                )}
              </div>

              <fieldset>
                <legend className={labelCls}>Bild</legend>
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  <label className="bg-paper text-muted flex aspect-square cursor-pointer items-center justify-center rounded-md text-[0.8125rem] has-[:checked]:shadow-[inset_0_0_0_2px_var(--color-ink)]">
                    <input type="radio" name="cover" value="" defaultChecked={!post?.cover} className="sr-only" />
                    Kein Bild
                  </label>
                  {PHOTO_LIBRARY.map((p) => (
                    <label
                      key={p.src}
                      className="relative aspect-square cursor-pointer overflow-hidden rounded-md has-[:checked]:shadow-[0_0_0_3px_var(--color-ink)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--color-gold-deep)]"
                    >
                      <input
                        type="radio"
                        name="cover"
                        value={p.src}
                        defaultChecked={post?.cover === p.src}
                        className="sr-only"
                      />
                      <Image src={p.src} alt={p.label} fill sizes="120px" className="object-cover" />
                    </label>
                  ))}
                </div>
              </fieldset>

              <details className="text-[0.875rem]">
                <summary className="text-muted cursor-pointer">Adresse anpassen</summary>
                <label className={`${labelCls} mt-3`}>
                  Slug (leer = aus dem Titel)
                  <input name="slug" maxLength={80} defaultValue={post?.slug} className={inputCls} />
                </label>
              </details>

              <div className="bg-paper sticky bottom-3 flex flex-wrap items-center gap-4 rounded-lg p-4 shadow-[0_12px_40px_-20px_rgba(42,34,28,0.35)]">
                <label className="flex cursor-pointer items-center gap-2.5 text-[0.9375rem] select-none">
                  <input
                    type="checkbox"
                    name="published"
                    defaultChecked={post?.published ?? false}
                    className="size-5 accent-[var(--color-ink)]"
                  />
                  Veröffentlichen
                </label>
                <span className="flex-1" />
                {post && (
                  <button
                    type="button"
                    className="text-[0.875rem] text-[#a3392c] underline underline-offset-4"
                    onClick={() => {
                      if (!window.confirm("Beitrag endgültig löschen?")) return;
                      update((st) => ({ ...st, posts: st.posts.filter((p) => p.id !== post.id) }));
                      toast({ title: "Beitrag gelöscht" });
                      router.replace("/admin/aktuelles");
                    }}
                  >
                    Löschen
                  </button>
                )}
                <button className={btnSm}>Speichern</button>
              </div>
            </form>
          </div>
        );
      }}
    </DemoShell>
  );
}

/** Liest den aktuellen Text aus dem Formular (ohne zusätzlichen Zustand). */
function BodyPreview() {
  const [text, setText] = useState("");
  useEffect(() => {
    const ta = document.querySelector<HTMLTextAreaElement>('textarea[name="body"]');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- einmalig beim Öffnen der Vorschau
    setText(ta?.value ?? "");
  }, []);
  return text.trim() ? <RichText text={text} /> : <p className="text-muted">Noch kein Text.</p>;
}

/* ───────────────────────── Einstellungen ───────────────────────── */

export function DemoSettings() {
  return (
    <DemoShell>
      {(s) => (
        <div className="flex flex-col gap-14">
          <Title title="Einstellungen" />
          <section>
            <h2 className="font-serif text-[1.75rem]">Hinweis oben auf der Website</h2>
            <p className="text-muted mt-1 text-[0.875rem]">
              Für Urlaub, geänderte Öffnungszeiten oder ein Angebot. In der Demo sehen Sie ihn auf der Website in diesem
              Browser.
            </p>
            <form
              className="bg-paper mt-5 flex flex-col gap-4 rounded-lg p-5"
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const text = field(fd, "announcement").slice(0, 200);
                const active = Boolean(fd.get("active")) && text.length > 0;
                update((st) => ({ ...st, announcement: { text, active } }));
                toast({
                  title: active ? "Hinweis ist jetzt sichtbar" : "Gespeichert (ausgeblendet)",
                  action: active ? { label: "Ansehen", href: "/" } : undefined,
                });
              }}
            >
              <label className={labelCls}>
                Text
                <input name="announcement" maxLength={200} defaultValue={s.announcement.text} className={inputCls} />
              </label>
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex cursor-pointer items-center gap-2.5 text-[0.9375rem] select-none">
                  <input
                    type="checkbox"
                    name="active"
                    defaultChecked={s.announcement.active}
                    className="size-5 accent-[var(--color-ink)]"
                  />
                  Anzeigen
                </label>
                <span className="flex-1" />
                <button className={btnSm}>Speichern</button>
              </div>
            </form>
          </section>
          <section>
            <h2 className="font-serif text-[1.75rem]">Zugang</h2>
            <p className="text-muted mt-1 text-[0.875rem]">
              In der freigeschalteten Version: eigenes Passwort, Termine aus der Datenbank, E-Mails an Kunden und{" "}
              {SALON.shortName}.
            </p>
          </section>
        </div>
      )}
    </DemoShell>
  );
}

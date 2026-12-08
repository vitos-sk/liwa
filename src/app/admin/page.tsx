import { getServiceGroups } from "@/lib/content";
import { ADMIN_LIVE } from "@/lib/admin-mode";
import { DemoBookings } from "./_demo/demo-admin";
import { addDays, berlinToInstant, formatLongDate, fromMinutes, toBerlin } from "@/lib/time";
import { SLOT_STEP_MIN } from "@/lib/slots";
import {
  addBookingAction,
  addClosureAction,
  cancelBookingAction,
  deleteClosureAction,
  restoreBookingAction,
  signOutAction,
} from "./actions";
import { AdminGate, PageTitle } from "./_components/gate";
import { AdminForm, Submit } from "./_components/form";
import { inputCls, labelCls } from "./_components/styles";

type BookingRow = {
  id: string;
  service_name: string;
  starts_at: string;
  ends_at: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  note: string | null;
  status: "pending" | "confirmed" | "cancelled";
  rescheduled_at: string | null;
};

type ClosureRow = { id: string; starts_at: string; ends_at: string; reason: string | null };

const DAYS_AHEAD = 21;
const TIMES = Array.from({ length: (18 - 9) * (60 / SLOT_STEP_MIN) }, (_, i) =>
  fromMinutes(9 * 60 + i * SLOT_STEP_MIN),
);

export default function AdminPage() {
  if (!ADMIN_LIVE) return <DemoBookings />;
  return (
    <AdminGate>
      {async (staff) => {
        const today = toBerlin(new Date()).date;
        const from = berlinToInstant(today, 0).toISOString();
        const to = berlinToInstant(addDays(today, DAYS_AHEAD), 0).toISOString();

        const [{ data: bookings }, { data: closures }, groups] = await Promise.all([
          staff.supabase
            .from("bookings")
            .select(
              "id, service_name, starts_at, ends_at, customer_name, customer_phone, customer_email, note, status, rescheduled_at",
            )
            .gte("starts_at", from)
            .lt("starts_at", to)
            .order("starts_at"),
          staff.supabase
            .from("closures")
            .select("id, starts_at, ends_at, reason")
            .gte("ends_at", from)
            .order("starts_at"),
          getServiceGroups(),
        ]);

        const rows = (bookings ?? []) as BookingRow[];
        const byDay = new Map<string, BookingRow[]>();
        for (const b of rows) {
          const day = toBerlin(new Date(b.starts_at)).date;
          byDay.set(day, [...(byDay.get(day) ?? []), b]);
        }
        const active = rows.filter((b) => b.status !== "cancelled");
        const todayCount = active.filter((b) => toBerlin(new Date(b.starts_at)).date === today).length;
        const weekCount = active.filter((b) => toBerlin(new Date(b.starts_at)).date < addDays(today, 7)).length;

        return (
          <div className="flex flex-col gap-16">
            <section>
              <PageTitle
                title={`Hallo, ${staff.name.split(" ")[0]}`}
                sub={`${formatLongDate(today)}`}
                aside={
                  <form action={signOutAction}>
                    <button className="text-muted hover:text-ink text-[0.875rem] underline underline-offset-4">
                      Abmelden
                    </button>
                  </form>
                }
              />
              <dl className="mt-8 grid grid-cols-3 gap-3">
                <Stat label="Heute" value={todayCount} />
                <Stat label="7 Tage" value={weekCount} />
                <Stat label={`${DAYS_AHEAD} Tage`} value={active.length} />
              </dl>
            </section>

            <section aria-labelledby="add-title">
              <details className="bg-paper group rounded-lg">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 [&::-webkit-details-marker]:hidden">
                  <span>
                    <span id="add-title" className="font-serif text-[1.5rem]">
                      Termin eintragen
                    </span>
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
                <AdminForm action={addBookingAction} resetOnSuccess className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
                  <label className={labelCls}>
                    Leistung
                    <select name="serviceId" required className={inputCls}>
                      {groups.map((g) => (
                        <optgroup key={g.title} label={g.title}>
                          {g.services.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.durationMin} Min.)
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className={labelCls}>
                      Tag
                      <input type="date" name="date" required min={today} defaultValue={today} className={inputCls} />
                    </label>
                    <label className={labelCls}>
                      Uhrzeit
                      <select name="time" required className={inputCls}>
                        {TIMES.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label className={labelCls}>
                    Name
                    <input name="name" required minLength={2} maxLength={80} autoComplete="off" className={inputCls} />
                  </label>
                  <label className={labelCls}>
                    Telefon (optional)
                    <input name="phone" type="tel" maxLength={30} autoComplete="off" className={inputCls} />
                  </label>
                  <div className="sm:col-span-2">
                    <Submit pendingLabel="Wird eingetragen …">Eintragen</Submit>
                  </div>
                </AdminForm>
              </details>
            </section>

            <section aria-labelledby="list-title">
              <h2 id="list-title" className="font-serif text-[1.75rem]">
                Kommende Termine
              </h2>
              {byDay.size === 0 && (
                <p className="bg-paper text-muted mt-6 rounded-lg p-6">
                  Noch keine Termine in den nächsten {DAYS_AHEAD} Tagen.
                </p>
              )}
              <div className="mt-6 flex flex-col gap-8">
                {[...byDay.entries()].map(([day, list]) => (
                  <div key={day}>
                    <h3 className="eyebrow">
                      {day === today ? "Heute" : day === addDays(today, 1) ? "Morgen" : formatLongDate(day)}
                      <span className="text-muted/70 ml-2 normal-case">
                        · {list.filter((b) => b.status !== "cancelled").length}
                      </span>
                    </h3>
                    <ul className="bg-paper mt-3 overflow-hidden rounded-lg">
                      {list.map((b) => (
                        <BookingItem key={b.id} b={b} />
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section aria-labelledby="closed-title">
              <h2 id="closed-title" className="font-serif text-[1.75rem]">
                Geschlossen
              </h2>
              <p className="text-muted mt-1 text-[0.875rem]">
                Urlaub, Feiertage, Fortbildung. An diesen Tagen ist online nichts buchbar.
              </p>

              <AdminForm
                action={addClosureAction}
                resetOnSuccess
                className="bg-paper mt-6 grid gap-3 rounded-lg p-5 sm:grid-cols-[1fr_1fr_1.5fr_auto] sm:items-end"
              >
                <label className={labelCls}>
                  Von
                  <input type="date" name="from" required min={today} className={inputCls} />
                </label>
                <label className={labelCls}>
                  Bis
                  <input type="date" name="to" required min={today} className={inputCls} />
                </label>
                <label className={labelCls}>
                  Grund (optional)
                  <input name="reason" maxLength={80} className={inputCls} />
                </label>
                <Submit>Schließen</Submit>
              </AdminForm>

              {(closures as ClosureRow[] | null)?.length ? (
                <ul className="bg-paper mt-4 overflow-hidden rounded-lg">
                  {(closures as ClosureRow[]).map((c) => {
                    const s = toBerlin(new Date(c.starts_at)).date;
                    const e = addDays(toBerlin(new Date(c.ends_at)).date, -1);
                    return (
                      <li
                        key={c.id}
                        className="border-line flex items-center justify-between gap-4 border-b px-5 py-4 last:border-0"
                      >
                        <div>
                          <p className="font-medium">
                            {s === e ? formatLongDate(s) : `${formatLongDate(s)} – ${formatLongDate(e)}`}
                          </p>
                          {c.reason && <p className="text-muted text-[0.875rem]">{c.reason}</p>}
                        </div>
                        <AdminForm action={deleteClosureAction}>
                          <input type="hidden" name="id" value={c.id} />
                          <Submit className="text-muted hover:bg-cream hover:text-ink rounded-md px-3 py-2 text-[0.8125rem]">
                            Entfernen
                          </Submit>
                        </AdminForm>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </section>
          </div>
        );
      }}
    </AdminGate>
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

function BookingItem({ b }: { b: BookingRow }) {
  const start = toBerlin(new Date(b.starts_at));
  const end = toBerlin(new Date(b.ends_at));
  const cancelled = b.status === "cancelled";
  const tel = b.customer_phone.replace(/[^+0-9]/g, "");
  return (
    <li
      className={`border-line flex items-center gap-4 border-b px-4 py-4 last:border-0 sm:px-5 ${cancelled ? "opacity-50" : ""}`}
    >
      <div className="w-16 shrink-0 tabular-nums sm:w-20">
        <p className={`font-medium ${cancelled ? "line-through" : ""}`}>{fromMinutes(start.minutes)}</p>
        <p className="text-muted text-[0.8125rem]">bis {fromMinutes(end.minutes)}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">
          {b.customer_name}
          {b.rescheduled_at && !cancelled && (
            <span className="bg-gold/15 text-gold-deep ml-2 rounded-md px-2 py-0.5 text-[0.6875rem] font-normal">
              verschoben
            </span>
          )}
          {b.note && (
            <span className="bg-cream text-muted ml-2 rounded-md px-2 py-0.5 text-[0.6875rem] font-normal">
              im Salon
            </span>
          )}
        </p>
        <p className="text-muted truncate text-[0.875rem]">
          {b.service_name}
          {tel.length >= 6 && (
            <>
              {" · "}
              <a href={`tel:${tel}`} className="text-ink underline-offset-4 hover:underline">
                {b.customer_phone}
              </a>
            </>
          )}
        </p>
      </div>
      <AdminForm
        action={cancelled ? restoreBookingAction : cancelBookingAction}
        confirm={cancelled ? undefined : `Termin von ${b.customer_name} stornieren?`}
      >
        <input type="hidden" name="id" value={b.id} />
        <Submit className="text-muted hover:bg-cream hover:text-ink rounded-md px-3 py-2 text-[0.8125rem] transition-colors">
          {cancelled ? "Wiederherstellen" : "Stornieren"}
        </Submit>
      </AdminForm>
    </li>
  );
}

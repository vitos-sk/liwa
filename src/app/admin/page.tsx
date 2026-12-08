import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getStaff } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { addDays, formatLongDate, fromMinutes, toBerlin, berlinToInstant } from "@/lib/time";
import {
  addClosureAction,
  cancelBookingAction,
  deleteClosureAction,
  restoreBookingAction,
  signOutAction,
} from "./actions";
import { NotConnected } from "./not-connected";

export default function AdminPage() {
  if (!isSupabaseConfigured) return <NotConnected />;
  return (
    <Suspense fallback={<p className="text-muted pt-16">Lädt …</p>}>
      <Dashboard />
    </Suspense>
  );
}

type BookingRow = {
  id: string;
  service_name: string;
  starts_at: string;
  ends_at: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  status: "pending" | "confirmed" | "cancelled";
};

type ClosureRow = { id: string; starts_at: string; ends_at: string; reason: string | null };

const DAYS_AHEAD = 21;

async function Dashboard() {
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");

  const today = toBerlin(new Date()).date;
  const from = berlinToInstant(today, 0).toISOString();
  const to = berlinToInstant(addDays(today, DAYS_AHEAD), 0).toISOString();

  const [{ data: bookings }, { data: closures }] = await Promise.all([
    staff.supabase
      .from("bookings")
      .select("id, service_name, starts_at, ends_at, customer_name, customer_phone, customer_email, status")
      .gte("starts_at", from)
      .lt("starts_at", to)
      .order("starts_at"),
    staff.supabase.from("closures").select("id, starts_at, ends_at, reason").gte("ends_at", from).order("starts_at"),
  ]);

  const byDay = new Map<string, BookingRow[]>();
  for (const b of (bookings ?? []) as BookingRow[]) {
    const day = toBerlin(new Date(b.starts_at)).date;
    byDay.set(day, [...(byDay.get(day) ?? []), b]);
  }
  const active = (bookings ?? []).filter((b) => b.status !== "cancelled").length;

  return (
    <div className="flex flex-col gap-20">
      <section>
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-muted">Hallo {staff.name}</p>
            <h1 className="text-h2 mt-1">
              {active} {active === 1 ? "Termin" : "Termine"}
            </h1>
            <p className="text-muted mt-2 text-[0.875rem]">in den nächsten {DAYS_AHEAD} Tagen</p>
          </div>
          <form action={signOutAction}>
            <button className="text-muted hover:text-ink text-[0.875rem] underline underline-offset-4">Abmelden</button>
          </form>
        </div>

        {byDay.size === 0 && <p className="bg-paper text-muted mt-10 rounded-2xl p-6">Noch keine Online-Termine.</p>}

        <div className="mt-10 flex flex-col gap-10">
          {[...byDay.entries()].map(([day, rows]) => (
            <div key={day}>
              <h2 className="eyebrow">{day === today ? "Heute" : formatLongDate(day)}</h2>
              <ul className="bg-paper mt-3 overflow-hidden rounded-2xl">
                {rows.map((b) => {
                  const start = toBerlin(new Date(b.starts_at));
                  const end = toBerlin(new Date(b.ends_at));
                  const cancelled = b.status === "cancelled";
                  return (
                    <li
                      key={b.id}
                      className={`border-line flex items-center gap-4 border-b px-5 py-4 last:border-0 ${cancelled ? "opacity-50" : ""}`}
                    >
                      <div className="w-24 shrink-0 tabular-nums">
                        <p className={`font-medium ${cancelled ? "line-through" : ""}`}>{fromMinutes(start.minutes)}</p>
                        <p className="text-muted text-[0.8125rem]">bis {fromMinutes(end.minutes)}</p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{b.customer_name}</p>
                        <p className="text-muted truncate text-[0.875rem]">
                          {b.service_name} ·{" "}
                          <a
                            href={`tel:${b.customer_phone.replace(/[^+0-9]/g, "")}`}
                            className="text-ink underline-offset-4 hover:underline"
                          >
                            {b.customer_phone}
                          </a>
                        </p>
                      </div>
                      <form action={cancelled ? restoreBookingAction : cancelBookingAction}>
                        <input type="hidden" name="id" value={b.id} />
                        <button className="text-muted hover:bg-cream hover:text-ink rounded-full px-3 py-1.5 text-[0.8125rem] transition-colors">
                          {cancelled ? "Wiederherstellen" : "Stornieren"}
                        </button>
                      </form>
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
          action={addClosureAction}
          className="bg-paper mt-6 grid gap-3 rounded-2xl p-5 sm:grid-cols-[1fr_1fr_1.5fr_auto] sm:items-end"
        >
          <label className="text-muted text-[0.8125rem]">
            Von
            <input
              type="date"
              name="from"
              required
              min={today}
              className="bg-cream text-ink mt-1 h-11 w-full rounded-xl px-3"
            />
          </label>
          <label className="text-muted text-[0.8125rem]">
            Bis
            <input
              type="date"
              name="to"
              required
              min={today}
              className="bg-cream text-ink mt-1 h-11 w-full rounded-xl px-3"
            />
          </label>
          <label className="text-muted text-[0.8125rem]">
            Grund (optional)
            <input name="reason" maxLength={80} className="bg-cream text-ink mt-1 h-11 w-full rounded-xl px-3" />
          </label>
          <button className="btn btn-gold btn-sm">Schließen</button>
        </form>

        {(closures as ClosureRow[] | null)?.length ? (
          <ul className="bg-paper mt-4 overflow-hidden rounded-2xl">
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
                  <form action={deleteClosureAction}>
                    <input type="hidden" name="id" value={c.id} />
                    <button className="text-muted hover:bg-cream hover:text-ink rounded-full px-3 py-1.5 text-[0.8125rem]">
                      Entfernen
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>
    </div>
  );
}

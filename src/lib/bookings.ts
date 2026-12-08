import "server-only";
import { createAdminClient } from "./supabase/admin";
import { availableSlots, BOOKING_WINDOW_DAYS, type Interval } from "./slots";
import { addDays, berlinToInstant, fromMinutes, toBerlin, toMinutes, weekdayOf } from "./time";
import { OPENING_HOURS, SALON } from "./site";
import type { Service } from "./services";

type DayLoad = { busy: Interval[]; closures: Interval[] };

const TOKEN_RE = /^[0-9a-f-]{36}$/i;

const toInterval = (r: { starts_at: string; ends_at: string }): Interval => ({
  start: new Date(r.starts_at),
  end: new Date(r.ends_at),
});

/**
 * Belegte Zeiten eines Tages (ohne personenbezogene Daten). Ohne Datenbank: leer.
 * excludeId: beim Umbuchen zählt der eigene Termin nicht als belegt.
 */
export async function getDayLoad(date: string, excludeId?: string): Promise<DayLoad> {
  const db = createAdminClient();
  if (!db) return { busy: [], closures: [] };

  const from = berlinToInstant(date, 0).toISOString();
  const to = berlinToInstant(addDays(date, 1), 0).toISOString();

  let bookingsQuery = db
    .from("bookings")
    .select("starts_at, ends_at")
    .neq("status", "cancelled")
    .lt("starts_at", to)
    .gt("ends_at", from);
  if (excludeId) bookingsQuery = bookingsQuery.neq("id", excludeId);

  const [bookings, closures] = await Promise.all([
    bookingsQuery,
    db.from("closures").select("starts_at, ends_at").lt("starts_at", to).gt("ends_at", from),
  ]);
  if (bookings.error) throw bookings.error;
  if (closures.error) throw closures.error;

  return { busy: bookings.data.map(toInterval), closures: closures.data.map(toInterval) };
}

export function isWithinWindow(date: string, now: Date): boolean {
  const today = toBerlin(now).date;
  return date >= today && date <= addDays(today, BOOKING_WINDOW_DAYS);
}

export async function getSlots(
  date: string,
  service: Pick<Service, "durationMin">,
  now = new Date(),
  excludeId?: string,
) {
  if (!isWithinWindow(date, now)) return [];
  const load = await getDayLoad(date, excludeId);
  return availableSlots({ date, durationMin: service.durationMin, now, ...load });
}

/** Nächster freier Termin (für "Heute noch frei: 15:30"). Sucht bis zu 14 Tage voraus. */
export async function getNextFree(now = new Date(), durationMin = 30): Promise<{ date: string; time: string } | null> {
  const today = toBerlin(now).date;
  for (let i = 0; i < 14; i++) {
    const date = addDays(today, i);
    if (!OPENING_HOURS[weekdayOf(date)]) continue;
    const slots = await getSlots(date, { durationMin }, now);
    if (slots.length) return { date, time: slots[0] };
  }
  return null;
}

/* ───────────────────────── Buchen ───────────────────────── */

export type NewBooking = {
  service: Service;
  date: string;
  time: string;
  name: string;
  phone: string;
  email: string | null;
};

export type InsertOutcome =
  { ok: true; token: string | null } | { ok: false; reason: "slot_taken" | "too_many" | "error" };

/** Max. offene Termine pro Telefonnummer: schützt vor Spam und Fehlbuchungen. */
const MAX_OPEN_PER_PHONE = 3;

export async function insertBooking(b: NewBooking): Promise<InsertOutcome> {
  const db = createAdminClient();
  if (!db) return { ok: true, token: null }; // Demo-Modus

  const start = berlinToInstant(b.date, toMinutes(b.time));
  const end = new Date(start.getTime() + b.service.durationMin * 60_000);

  const { count, error: countError } = await db
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("customer_phone", b.phone)
    .neq("status", "cancelled")
    .gt("starts_at", new Date().toISOString());
  if (countError) return { ok: false, reason: "error" };
  if ((count ?? 0) >= MAX_OPEN_PER_PHONE) return { ok: false, reason: "too_many" };

  // Freien Platz suchen. Die Exclusion-Constraint verhindert Doppelbuchungen auch bei gleichzeitigen Anfragen.
  for (let seat = 1; seat <= SALON.capacity; seat++) {
    const { data, error } = await db
      .from("bookings")
      .insert({
        service_id: b.service.id,
        service_name: b.service.name,
        starts_at: start.toISOString(),
        ends_at: end.toISOString(),
        seat,
        customer_name: b.name,
        customer_phone: b.phone,
        customer_email: b.email,
      })
      .select("cancel_token")
      .single();
    if (!error) return { ok: true, token: data.cancel_token as string };
    if (error.code !== "23P01") {
      console.error("[booking] insert failed", error.code, error.message);
      return { ok: false, reason: "error" };
    }
  }
  return { ok: false, reason: "slot_taken" };
}

/* ───────────────────────── Verwalten per Link ───────────────────────── */

export type ManagedBooking = {
  id: string;
  serviceId: string;
  serviceName: string;
  startsAt: Date;
  endsAt: Date;
  status: "pending" | "confirmed" | "cancelled";
  name: string;
  phone: string;
  email: string | null;
};

type Row = {
  id: string;
  service_id: string;
  service_name: string;
  starts_at: string;
  ends_at: string;
  status: ManagedBooking["status"];
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
};

const ROW_FIELDS =
  "id, service_id, service_name, starts_at, ends_at, status, customer_name, customer_phone, customer_email";

const fromRow = (r: Row): ManagedBooking => ({
  id: r.id,
  serviceId: r.service_id,
  serviceName: r.service_name,
  startsAt: new Date(r.starts_at),
  endsAt: new Date(r.ends_at),
  status: r.status,
  name: r.customer_name,
  phone: r.customer_phone,
  email: r.customer_email,
});

export async function findByToken(token: string): Promise<ManagedBooking | null> {
  const db = createAdminClient();
  if (!db || !TOKEN_RE.test(token)) return null;
  const { data } = await db.from("bookings").select(ROW_FIELDS).eq("cancel_token", token).maybeSingle();
  return data ? fromRow(data as Row) : null;
}

export async function cancelByToken(token: string): Promise<ManagedBooking | null> {
  const db = createAdminClient();
  if (!db || !TOKEN_RE.test(token)) return null;
  const { data, error } = await db
    .from("bookings")
    .update({ status: "cancelled" })
    .eq("cancel_token", token)
    .neq("status", "cancelled")
    .gt("starts_at", new Date().toISOString())
    .select(ROW_FIELDS);
  if (error || !data?.length) return null;
  return fromRow(data[0] as Row);
}

export type RescheduleOutcome =
  | { ok: true; before: ManagedBooking; after: ManagedBooking }
  | { ok: false; reason: "not_found" | "slot_taken" | "error" };

/** Termin auf neue Zeit legen. Gleiche Leistung, gleiche Dauer; Platz wird neu gesucht. */
export async function rescheduleByToken(
  token: string,
  service: Service,
  date: string,
  time: string,
): Promise<RescheduleOutcome> {
  const db = createAdminClient();
  if (!db || !TOKEN_RE.test(token)) return { ok: false, reason: "not_found" };

  const before = await findByToken(token);
  if (!before || before.status === "cancelled" || before.startsAt <= new Date()) {
    return { ok: false, reason: "not_found" };
  }

  const start = berlinToInstant(date, toMinutes(time));
  const end = new Date(start.getTime() + service.durationMin * 60_000);

  for (let seat = 1; seat <= SALON.capacity; seat++) {
    const { data, error } = await db
      .from("bookings")
      .update({
        starts_at: start.toISOString(),
        ends_at: end.toISOString(),
        seat,
        rescheduled_at: new Date().toISOString(),
        reminder_sent_at: null,
      })
      .eq("id", before.id)
      .neq("status", "cancelled")
      .select(ROW_FIELDS);
    if (!error && data?.length) return { ok: true, before, after: fromRow(data[0] as Row) };
    if (error && error.code !== "23P01") {
      console.error("[booking] reschedule failed", error.code, error.message);
      return { ok: false, reason: "error" };
    }
  }
  return { ok: false, reason: "slot_taken" };
}

/* ───────────────────────── Warteliste ───────────────────────── */

const MAX_WAITLIST_PER_EMAIL = 5;

export async function joinWaitlist(entry: {
  serviceId: string;
  date: string;
  name: string | null;
  email: string;
}): Promise<"ok" | "too_many" | "error"> {
  const db = createAdminClient();
  if (!db) return "ok"; // Demo

  const { count } = await db
    .from("waitlist")
    .select("id", { count: "exact", head: true })
    .eq("email", entry.email)
    .is("notified_at", null);
  if ((count ?? 0) >= MAX_WAITLIST_PER_EMAIL) return "too_many";

  const { error } = await db
    .from("waitlist")
    .upsert(
      { service_id: entry.serviceId, date: entry.date, name: entry.name, email: entry.email },
      { onConflict: "email,date,service_id", ignoreDuplicates: true },
    );
  if (error) {
    console.error("[waitlist] insert failed", error.code, error.message);
    return "error";
  }
  return "ok";
}

export type WaitlistHit = { email: string; name: string | null; serviceId: string; date: string; slots: string[] };

/**
 * Nach Storno/Umbuchung: Wer für diesen Tag wartet und jetzt einen Platz bekommen kann, wird benachrichtigt.
 * Gibt die zu benachrichtigenden Einträge zurück und markiert sie (jeder wird nur einmal benachrichtigt).
 */
export async function claimWaitlistHits(date: string, resolve: (id: string) => Promise<Service | undefined>) {
  const db = createAdminClient();
  if (!db) return [];
  const { data } = await db
    .from("waitlist")
    .select("id, email, name, service_id")
    .eq("date", date)
    .is("notified_at", null)
    .limit(50);
  if (!data?.length) return [];

  const slotsByService = new Map<string, string[]>();
  const hits: WaitlistHit[] = [];
  for (const w of data) {
    if (!slotsByService.has(w.service_id)) {
      const service = await resolve(w.service_id);
      slotsByService.set(w.service_id, service?.bookable ? await getSlots(date, service) : []);
    }
    const slots = slotsByService.get(w.service_id)!;
    if (!slots.length) continue;
    const { data: claimed } = await db
      .from("waitlist")
      .update({ notified_at: new Date().toISOString() })
      .eq("id", w.id)
      .is("notified_at", null)
      .select("id");
    if (claimed?.length) hits.push({ email: w.email, name: w.name, serviceId: w.service_id, date, slots });
  }
  return hits;
}

/* ───────────────────────── Erinnerung (Vortag) ───────────────────────── */

export type ReminderRow = { id: string; token: string; booking: ManagedBooking };

/**
 * Alle Termine von morgen (Berliner Zeit) mit E-Mail, die noch keine Erinnerung bekommen haben.
 * Markiert sie sofort (atomar), damit parallele Läufe nichts doppelt senden.
 * Wer erst in den letzten 6 Stunden gebucht hat, bekommt keine Erinnerung (Bestätigung ist noch frisch).
 */
export async function claimReminders(now = new Date()): Promise<ReminderRow[]> {
  const db = createAdminClient();
  if (!db) return [];
  const tomorrow = addDays(toBerlin(now).date, 1);
  const { data, error } = await db
    .from("bookings")
    .update({ reminder_sent_at: now.toISOString() })
    .neq("status", "cancelled")
    .not("customer_email", "is", null)
    .is("reminder_sent_at", null)
    .gte("starts_at", berlinToInstant(tomorrow, 0).toISOString())
    .lt("starts_at", berlinToInstant(addDays(tomorrow, 1), 0).toISOString())
    .lt("created_at", new Date(now.getTime() - 6 * 3600_000).toISOString())
    .select(`${ROW_FIELDS}, cancel_token`);
  if (error) {
    console.error("[reminder] claim failed", error.message);
    return [];
  }
  return (data as (Row & { cancel_token: string })[]).map((r) => ({
    id: r.id,
    token: r.cancel_token,
    booking: fromRow(r),
  }));
}

export async function unclaimReminder(id: string) {
  await createAdminClient()?.from("bookings").update({ reminder_sent_at: null }).eq("id", id);
}

/** "HH:MM" eines Zeitpunkts in Berlin */
export const berlinTime = (d: Date) => fromMinutes(toBerlin(d).minutes);
export const berlinDate = (d: Date) => toBerlin(d).date;

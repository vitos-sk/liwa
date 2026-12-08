import "server-only";
import { createAdminClient } from "./supabase/admin";
import { availableSlots, BOOKING_WINDOW_DAYS, type Interval } from "./slots";
import { addDays, berlinToInstant, toBerlin, toMinutes } from "./time";
import { SALON } from "./site";
import type { Service } from "./services";

type DayLoad = { busy: Interval[]; closures: Interval[] };

const toInterval = (r: { starts_at: string; ends_at: string }): Interval => ({
  start: new Date(r.starts_at),
  end: new Date(r.ends_at),
});

/** Belegte Zeiten eines Tages (ohne personenbezogene Daten). Ohne Datenbank: leer. */
export async function getDayLoad(date: string): Promise<DayLoad> {
  const db = createAdminClient();
  if (!db) return { busy: [], closures: [] };

  const from = berlinToInstant(date, 0).toISOString();
  const to = berlinToInstant(addDays(date, 1), 0).toISOString();

  const [bookings, closures] = await Promise.all([
    db.from("bookings").select("starts_at, ends_at").neq("status", "cancelled").lt("starts_at", to).gt("ends_at", from),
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

export async function getSlots(date: string, service: Service, now = new Date()) {
  if (!isWithinWindow(date, now)) return [];
  const load = await getDayLoad(date);
  return availableSlots({ date, durationMin: service.durationMin, now, ...load });
}

export type NewBooking = {
  service: Service;
  date: string;
  time: string;
  name: string;
  phone: string;
  email: string | null;
};

export type InsertOutcome =
  { ok: true; cancelToken: string | null } | { ok: false; reason: "slot_taken" | "too_many" | "error" };

/** Max. offene Termine pro Telefonnummer: schützt vor Spam und Fehlbuchungen. */
const MAX_OPEN_PER_PHONE = 3;

export async function insertBooking(b: NewBooking): Promise<InsertOutcome> {
  const db = createAdminClient();
  if (!db) return { ok: true, cancelToken: null }; // Demo-Modus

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
    if (!error) return { ok: true, cancelToken: data.cancel_token as string };
    if (error.code !== "23P01") {
      console.error("[booking] insert failed", error.code, error.message);
      return { ok: false, reason: "error" };
    }
  }
  return { ok: false, reason: "slot_taken" };
}

export type BookingByToken = {
  id: string;
  serviceName: string;
  startsAt: Date;
  status: "pending" | "confirmed" | "cancelled";
};

export async function findByCancelToken(token: string): Promise<BookingByToken | null> {
  const db = createAdminClient();
  if (!db || !/^[0-9a-f-]{36}$/i.test(token)) return null;
  const { data } = await db
    .from("bookings")
    .select("id, service_name, starts_at, status")
    .eq("cancel_token", token)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    serviceName: data.service_name,
    startsAt: new Date(data.starts_at),
    status: data.status,
  };
}

export async function cancelByToken(token: string): Promise<boolean> {
  const db = createAdminClient();
  if (!db || !/^[0-9a-f-]{36}$/i.test(token)) return false;
  const { data, error } = await db
    .from("bookings")
    .update({ status: "cancelled" })
    .eq("cancel_token", token)
    .gt("starts_at", new Date().toISOString())
    .select("id");
  return !error && (data?.length ?? 0) > 0;
}

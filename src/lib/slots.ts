/**
 * Reine Logik für freie Termine. Keine I/O, damit sie in Client, Server und Tests identisch läuft.
 */
import { OPENING_HOURS, SALON, type DayHours } from "./site";
import { addDays, berlinToInstant, toBerlin, toMinutes, fromMinutes, weekdayOf } from "./time";

export const SLOT_STEP_MIN = 30;
/** Mindestvorlauf für Online-Buchungen. */
export const LEAD_TIME_MIN = 60;
/** Wie weit im Voraus gebucht werden kann. */
export const BOOKING_WINDOW_DAYS = 28;

export type Interval = { start: Date; end: Date };

export type SlotInput = {
  date: string;
  durationMin: number;
  now: Date;
  /** Belegte Zeiten (Buchungen), je Eintrag ein Platz */
  busy?: Interval[];
  /** Geschlossene Zeiten (Urlaub, Pause): blockieren alle Plätze */
  closures?: Interval[];
  hours?: readonly DayHours[];
  capacity?: number;
  step?: number;
  leadMin?: number;
};

const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

/** Liefert freie Startzeiten "HH:MM" für einen Tag. */
export function availableSlots({
  date,
  durationMin,
  now,
  busy = [],
  closures = [],
  hours = OPENING_HOURS,
  capacity = SALON.capacity,
  step = SLOT_STEP_MIN,
  leadMin = LEAD_TIME_MIN,
}: SlotInput): string[] {
  const day = hours[weekdayOf(date)];
  if (!day || durationMin <= 0) return [];

  const open = toMinutes(day.open);
  const close = toMinutes(day.close);
  const earliest = new Date(now.getTime() + leadMin * 60_000);
  const result: string[] = [];

  for (let m = open; m + durationMin <= close; m += step) {
    const slot: Interval = {
      start: berlinToInstant(date, m),
      end: berlinToInstant(date, m + durationMin),
    };
    if (slot.start < earliest) continue;
    if (closures.some((c) => overlaps(c, slot))) continue;
    if (!hasCapacity(slot, busy, capacity)) continue;
    result.push(fromMinutes(m));
  }
  return result;
}

/**
 * Prüft, ob während des gesamten Intervalls zu jedem Zeitpunkt höchstens capacity-1 Buchungen laufen.
 * (Sweep über alle Start-/Endpunkte innerhalb des Intervalls.)
 */
export function hasCapacity(slot: Interval, busy: Interval[], capacity: number): boolean {
  const relevant = busy.filter((b) => overlaps(b, slot));
  if (relevant.length < capacity) return true;
  const points = [slot.start, ...relevant.map((b) => b.start)].filter((p) => p >= slot.start && p < slot.end);
  return points.every((p) => relevant.filter((b) => b.start <= p && p < b.end).length < capacity);
}

export type BookableDay = { date: string; weekday: number; open: boolean };

/** Die nächsten Tage für die Datumsauswahl (inkl. Ruhetagen, damit der Kalender lückenlos bleibt). */
export function upcomingDays(now: Date, count = 14, hours = OPENING_HOURS): BookableDay[] {
  const today = toBerlin(now).date;
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(today, i);
    const weekday = weekdayOf(date);
    return { date, weekday, open: hours[weekday] !== null };
  });
}

/** Ist der Salon gerade geöffnet? Für die Anzeige "Jetzt geöffnet". */
export function openState(now: Date, hours = OPENING_HOURS) {
  const z = toBerlin(now);
  const today = hours[z.weekday];
  if (today && z.minutes >= toMinutes(today.open) && z.minutes < toMinutes(today.close)) {
    return { open: true as const, until: today.close };
  }
  // Nächste Öffnung suchen
  for (let i = 0; i < 8; i++) {
    const date = addDays(z.date, i);
    const h = hours[weekdayOf(date)];
    if (!h) continue;
    if (i === 0 && z.minutes >= toMinutes(h.open)) continue;
    return { open: false as const, nextDayOffset: i, nextWeekday: weekdayOf(date), opens: h.open };
  }
  return { open: false as const, nextDayOffset: -1, nextWeekday: -1, opens: "" };
}

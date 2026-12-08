/**
 * Zeit-Helfer für Europe/Berlin, ohne Bibliothek.
 * Daten werden als "YYYY-MM-DD" (lokales Datum im Salon) und Zeiten als "HH:MM" übergeben,
 * in der Datenbank liegen echte Zeitpunkte (timestamptz, UTC).
 */
const TZ = "Europe/Berlin";

const partsFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export type ZonedParts = {
  /** YYYY-MM-DD */
  date: string;
  /** Minuten seit Mitternacht */
  minutes: number;
  /** 0 = Sonntag */
  weekday: number;
};

/** Wandelt einen Zeitpunkt in Berliner Ortszeit um. */
export function toBerlin(instant: Date): ZonedParts {
  const p = Object.fromEntries(partsFmt.formatToParts(instant).map((x) => [x.type, x.value]));
  const date = `${p.year}-${p.month}-${p.day}`;
  return { date, minutes: Number(p.hour) * 60 + Number(p.minute), weekday: weekdayOf(date) };
}

/** Wochentag eines Kalenderdatums (unabhängig von Zeitzone). */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function fromMinutes(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

/**
 * Berliner Ortszeit (Datum + Minuten) → Zeitpunkt (UTC).
 * Funktioniert auch an den Tagen der Zeitumstellung.
 */
export function berlinToInstant(date: string, minutes: number): Date {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, 0, minutes);
  // Offset an der geschätzten Stelle bestimmen und zweimal korrigieren (deckt DST-Grenzen ab).
  let ts = guess;
  for (let i = 0; i < 2; i++) {
    const z = toBerlin(new Date(ts));
    const [zy, zm, zd] = z.date.split("-").map(Number);
    const asUtc = Date.UTC(zy, zm - 1, zd, 0, z.minutes);
    ts += guess - asUtc;
  }
  return new Date(ts);
}

const longDateFmt = new Intl.DateTimeFormat("de-DE", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** "Dienstag, 9. Dezember" */
export function formatLongDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return longDateFmt.format(new Date(Date.UTC(y, m - 1, d)));
}

const monthShortFmt = new Intl.DateTimeFormat("de-DE", { month: "short", timeZone: "UTC" });

export function formatMonthShort(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return monthShortFmt.format(new Date(Date.UTC(y, m - 1, d))).replace(".", "");
}

export function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

const shortDateFmt = new Intl.DateTimeFormat("de-DE", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "Mi., 9. Dez." */
export function formatShortDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return shortDateFmt.format(new Date(Date.UTC(y, m - 1, d)));
}

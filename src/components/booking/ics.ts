import type { BookingResult } from "@/lib/booking-schema";
import { SALON } from "@/lib/site";
import { berlinToInstant, toMinutes } from "@/lib/time";

const stamp = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
const escape = (s: string) => s.replace(/[\\,;]/g, (c) => `\\${c}`);

/** Kalendereintrag (.ics) für Apple/Google/Outlook, komplett im Browser erzeugt. */
export function downloadIcs(b: Pick<BookingResult, "date" | "time" | "durationMin" | "serviceName">) {
  const start = berlinToInstant(b.date, toMinutes(b.time));
  const end = new Date(start.getTime() + b.durationMin * 60_000);
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LIWA//Termin//DE",
    "BEGIN:VEVENT",
    `UID:${stamp(start)}-${Math.random().toString(36).slice(2)}@liwa`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escape(`${b.serviceName} bei LIWA`)}`,
    `LOCATION:${escape(`${SALON.name}, ${SALON.street}, ${SALON.zip} Freiburg`)}`,
    `DESCRIPTION:${escape(`Fragen oder Absage: ${SALON.phone}`)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    "DESCRIPTION:Termin bei LIWA",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `LIWA-Termin-${b.date}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

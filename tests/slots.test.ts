import { describe, expect, it } from "vitest";
import { availableSlots, hasCapacity, openState, upcomingDays } from "@/lib/slots";
import { berlinToInstant, toBerlin, addDays, isValidDate } from "@/lib/time";

const at = (iso: string) => new Date(iso);
// Ein Montag weit in der Vergangenheit relativ zum Testdatum → kein Vorlauf-Problem
const MONDAY = "2026-12-14";
const EARLY = at("2026-12-01T08:00:00Z");

describe("time", () => {
  it("rechnet Winterzeit (UTC+1) korrekt um", () => {
    expect(berlinToInstant("2026-12-14", 9 * 60).toISOString()).toBe("2026-12-14T08:00:00.000Z");
  });
  it("rechnet Sommerzeit (UTC+2) korrekt um", () => {
    expect(berlinToInstant("2026-07-14", 9 * 60).toISOString()).toBe("2026-07-14T07:00:00.000Z");
  });
  it("funktioniert am Tag der Zeitumstellung", () => {
    // 29.03.2026: 02:00 → 03:00
    expect(berlinToInstant("2026-03-29", 9 * 60).toISOString()).toBe("2026-03-29T07:00:00.000Z");
    expect(berlinToInstant("2026-10-25", 9 * 60).toISOString()).toBe("2026-10-25T08:00:00.000Z");
  });
  it("liefert Berliner Datum auch kurz vor Mitternacht UTC", () => {
    expect(toBerlin(at("2026-12-14T23:30:00Z"))).toMatchObject({ date: "2026-12-15", minutes: 30 });
  });
  it("addiert Tage über Monatsgrenzen", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });
  it("validiert Datumsangaben", () => {
    expect(isValidDate("2026-02-30")).toBe(false);
    expect(isValidDate("2026-12-14")).toBe(true);
    expect(isValidDate("14.12.2026")).toBe(false);
  });
});

describe("availableSlots", () => {
  it("bietet von 09:00 bis Ende minus Dauer an", () => {
    const s = availableSlots({ date: MONDAY, durationMin: 60, now: EARLY });
    expect(s[0]).toBe("09:00");
    expect(s.at(-1)).toBe("17:00");
    expect(s).toHaveLength(17);
  });
  it("ist sonntags leer", () => {
    expect(availableSlots({ date: "2026-12-13", durationMin: 30, now: EARLY })).toEqual([]);
  });
  it("beachtet den Vorlauf von 60 Minuten", () => {
    const now = berlinToInstant(MONDAY, 10 * 60 + 10); // 10:10
    expect(availableSlots({ date: MONDAY, durationMin: 30, now })[0]).toBe("11:30");
  });
  it("blockiert erst, wenn alle Plätze belegt sind", () => {
    const b = (h: number) => ({
      start: berlinToInstant(MONDAY, h * 60),
      end: berlinToInstant(MONDAY, h * 60 + 60),
    });
    const one = availableSlots({ date: MONDAY, durationMin: 60, now: EARLY, busy: [b(10)], capacity: 2 });
    expect(one).toContain("10:00");
    const two = availableSlots({ date: MONDAY, durationMin: 60, now: EARLY, busy: [b(10), b(10)], capacity: 2 });
    expect(two).not.toContain("10:00");
    expect(two).not.toContain("09:30");
    expect(two).toContain("09:00");
    expect(two).toContain("11:00");
  });
  it("blockiert Schließzeiten für alle Plätze", () => {
    const closure = { start: berlinToInstant(MONDAY, 12 * 60), end: berlinToInstant(MONDAY, 13 * 60) };
    const s = availableSlots({ date: MONDAY, durationMin: 30, now: EARLY, closures: [closure] });
    expect(s).not.toContain("12:00");
    expect(s).not.toContain("12:30");
    expect(s).toContain("13:00");
  });
});

describe("hasCapacity", () => {
  it("zählt nur gleichzeitige Buchungen", () => {
    const mk = (a: number, b: number) => ({
      start: berlinToInstant(MONDAY, a),
      end: berlinToInstant(MONDAY, b),
    });
    // zwei Buchungen hintereinander, nicht gleichzeitig → mit Kapazität 2 noch frei
    expect(hasCapacity(mk(600, 720), [mk(600, 660), mk(660, 720)], 2)).toBe(true);
    expect(hasCapacity(mk(600, 720), [mk(600, 660), mk(630, 720)], 2)).toBe(false);
  });
});

describe("openState / upcomingDays", () => {
  it("erkennt geöffnet", () => {
    expect(openState(berlinToInstant(MONDAY, 10 * 60))).toEqual({ open: true, until: "18:00" });
  });
  it("Samstagabend → nächste Öffnung Montag", () => {
    const s = openState(berlinToInstant("2026-12-12", 19 * 60));
    expect(s).toMatchObject({ open: false, nextDayOffset: 2, nextWeekday: 1, opens: "09:00" });
  });
  it("frühmorgens → heute um 09:00", () => {
    expect(openState(berlinToInstant(MONDAY, 7 * 60))).toMatchObject({ open: false, nextDayOffset: 0 });
  });
  it("liefert lückenlose Tage mit Ruhetag", () => {
    const days = upcomingDays(berlinToInstant(MONDAY, 600), 7);
    expect(days.map((d) => d.open)).toEqual([true, true, true, true, true, true, false]);
  });
});

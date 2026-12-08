"use client";

import { useSyncExternalStore } from "react";
import { WEEKDAYS } from "./site";
import { addDays, toBerlin } from "./time";

/**
 * Nächster freier Termin, geteilt von Hero und Widget (eine Anfrage), alle 5 Minuten frisch.
 * undefined = lädt, null = nichts frei / Fehler.
 */
export type NextFree = { date: string; time: string } | null;

let value: NextFree | undefined;
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

async function load() {
  try {
    const res = await fetch("/api/availability", { cache: "no-store" });
    value = res.ok ? ((await res.json()) as { next: NextFree }).next : null;
  } catch {
    value = null;
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  if (listeners.size === 1) {
    if (value === undefined) void load();
    timer = setInterval(load, 5 * 60_000);
  }
  return () => {
    listeners.delete(l);
    if (listeners.size === 0 && timer) clearInterval(timer);
  };
};

export function useNextFree(): NextFree | undefined {
  return useSyncExternalStore(
    subscribe,
    () => value,
    () => undefined,
  );
}

/** "Heute noch frei" / "Morgen frei ab" / "Mittwoch frei ab" */
export function nextFreeLabel(n: { date: string }, now = new Date()) {
  const today = toBerlin(now).date;
  if (n.date === today) return { lead: "Heute noch frei", short: "Heute" };
  if (n.date === addDays(today, 1)) return { lead: "Morgen frei ab", short: "Morgen" };
  const [y, m, d] = n.date.split("-").map(Number);
  const wd = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return { lead: `${wd} frei ab`, short: wd };
}

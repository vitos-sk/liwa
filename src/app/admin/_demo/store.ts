"use client";

import { useSyncExternalStore } from "react";
import seed from "@/data/demo-admin.json";
import { getService, type ServiceOverride } from "@/lib/services";
import { OPENING_HOURS } from "@/lib/site";
import { addDays, toBerlin, weekdayOf } from "@/lib/time";
import { SITE_BOOKINGS_KEY, type SiteBooking } from "@/lib/demo-bookings";

/**
 * Demo-Verwaltung: Startdaten aus src/data/demo-admin.json, Änderungen im localStorage dieses Browsers.
 * Gleiche Bedienung wie die echte Verwaltung (Supabase), nur ohne Server. Umschalten: ADMIN_MODE=live.
 */
export type DemoBooking = {
  id: string;
  serviceId: string;
  serviceName: string;
  date: string;
  time: string;
  durationMin: number;
  name: string;
  phone: string;
  status: "confirmed" | "cancelled";
  source: "online" | "salon";
  rescheduled?: boolean;
};
export type DemoWait = {
  id: string;
  serviceId: string;
  date: string;
  name: string | null;
  email: string;
  notified: boolean;
};
export type DemoClosure = { id: string; from: string; to: string; reason: string | null };
export type DemoPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  cover: string | null;
  published: boolean;
  publishedAt: string | null;
  updatedAt: string;
};
export type DemoState = {
  v: 1;
  bookings: DemoBooking[];
  waitlist: DemoWait[];
  closures: DemoClosure[];
  posts: DemoPost[];
  overrides: ServiceOverride[];
  announcement: { text: string; active: boolean };
};

const KEY = "liwa-demo-admin-v1";
const SESSION_KEY = "liwa-demo-session";

const uid = () => Math.random().toString(36).slice(2, 10);

/** Tag relativ zu heute, Sonntage werden übersprungen. */
function openDay(offset: number) {
  let d = addDays(toBerlin(new Date()).date, offset);
  while (!OPENING_HOURS[weekdayOf(d)]) d = addDays(d, 1);
  return d;
}

function buildSeed(): DemoState {
  const now = new Date().toISOString();
  return {
    v: 1,
    bookings: seed.bookings.map((b) => {
      const s = getService(b.serviceId);
      return {
        id: uid(),
        serviceId: b.serviceId,
        serviceName: s?.name ?? b.serviceId,
        date: openDay(b.day),
        time: b.time,
        durationMin: s?.durationMin ?? 30,
        name: b.name,
        phone: b.phone,
        status: "cancelled" in b && b.cancelled ? "cancelled" : "confirmed",
        source: b.source as "online" | "salon",
        rescheduled: "rescheduled" in b ? Boolean(b.rescheduled) : false,
      };
    }),
    waitlist: seed.waitlist.map((w) => ({
      id: uid(),
      serviceId: w.serviceId,
      date: openDay(w.day),
      name: w.name,
      email: w.email,
      notified: "notified" in w ? Boolean(w.notified) : false,
    })),
    closures: seed.closures.map((c) => {
      const from = addDays(toBerlin(new Date()).date, c.day);
      return { id: uid(), from, to: addDays(from, c.days - 1), reason: c.reason };
    }),
    posts: seed.posts.map((p) => ({
      id: uid(),
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      body: p.body,
      cover: p.cover,
      published: p.published,
      publishedAt: p.published ? new Date(Date.now() + p.day * 86_400_000).toISOString() : null,
      updatedAt: now,
    })),
    overrides: [],
    announcement: seed.announcement,
  };
}

let cache: DemoState | null = null;
const listeners = new Set<() => void>();

function read(): DemoState {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as DemoState) : buildSeed();
  } catch {
    cache = buildSeed();
  }
  return cache;
}

function write(next: DemoState) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // privater Modus: Demo läuft im Speicher weiter
  }
  listeners.forEach((l) => l());
}

export function update(fn: (s: DemoState) => DemoState) {
  write(fn(read()));
}

export function resetDemo() {
  try {
    localStorage.removeItem(SITE_BOOKINGS_KEY);
  } catch {}
  write(buildSeed());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === SITE_BOOKINGS_KEY) {
      cache = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
};

/** Demo-Zustand; null auf dem Server (vor dem ersten Rendern im Browser). */
export function useDemo(): DemoState | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

/* ───────── Buchungen von der Website (Demo) ───────── */

export function readSiteBookings(): DemoBooking[] {
  try {
    const list = JSON.parse(localStorage.getItem(SITE_BOOKINGS_KEY) ?? "[]") as (SiteBooking & { id: string })[];
    return list.map((b) => ({ ...b, status: "confirmed", source: "online" }));
  } catch {
    return [];
  }
}

/** Website-Buchungen einmalig in den Demo-Zustand übernehmen. */
export function mergeSiteBookings() {
  const site = readSiteBookings();
  if (!site.length) return;
  update((s) => ({ ...s, bookings: [...s.bookings, ...site] }));
  try {
    localStorage.removeItem(SITE_BOOKINGS_KEY);
  } catch {}
}

/* ───────── Anmeldung (Demo) ───────── */

export const DEMO_USER = "demo";
export const DEMO_PASSWORD = "demo";

export function demoSignIn(user: string, pw: string) {
  const ok = user.trim().toLowerCase() === DEMO_USER && pw === DEMO_PASSWORD;
  if (ok) sessionStorage.setItem(SESSION_KEY, "1");
  return ok;
}
export const demoSignedIn = () => {
  try {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
};
export const demoSignOut = () => sessionStorage.removeItem(SESSION_KEY);

export const newId = uid;

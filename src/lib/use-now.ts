"use client";

import { useSyncExternalStore } from "react";

/**
 * Aktuelle Zeit, minutengenau. Auf dem Server (Prerender) null, damit die statische Seite
 * keine veraltete Uhrzeit einbackt; im Browser aktualisiert sie sich jede Minute.
 */
const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 30_000);
  return () => clearInterval(id);
};
const getSnapshot = () => Math.floor(Date.now() / 60_000);
const getServerSnapshot = () => null;

export function useNow(): Date | null {
  const minute = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return minute === null ? null : new Date(minute * 60_000);
}

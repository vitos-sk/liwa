"use client";

import { useSyncExternalStore } from "react";

/** Media Query als Wert (false auf dem Server). Für Effekte, die nur auf großen Bildschirmen laufen sollen. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

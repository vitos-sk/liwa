/** Brücke zwischen Seite und Buchungs-Widget: "Diese Leistung buchen" von überall aus. */
export const BOOK_EVENT = "liwa:book";

export type BookRequest = { serviceId?: string; date?: string };

/** Öffnet das Widget (optional direkt mit Leistung/Tag) und scrollt hin. */
export function requestBooking(serviceId?: string, date?: string) {
  window.dispatchEvent(new CustomEvent<BookRequest>(BOOK_EVENT, { detail: { serviceId, date } }));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("termin")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

/** Brücke zwischen Seite und Buchungs-Widget: "Diese Leistung buchen" von überall aus. */
export const BOOK_EVENT = "liwa:book";

export function requestBooking(serviceId: string) {
  window.dispatchEvent(new CustomEvent<string>(BOOK_EVENT, { detail: serviceId }));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("termin")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

/**
 * Demo-Modus: Buchungen von der Website landen im Browser und erscheinen in der Demo-Verwaltung.
 * So kann man den ganzen Ablauf (buchen → in der Verwaltung sehen) ohne Datenbank zeigen.
 */
export const SITE_BOOKINGS_KEY = "liwa-demo-bookings";

export type SiteBooking = {
  serviceId: string;
  serviceName: string;
  date: string;
  time: string;
  durationMin: number;
  name: string;
  phone: string;
};

export function addSiteBooking(b: SiteBooking) {
  try {
    const list = JSON.parse(localStorage.getItem(SITE_BOOKINGS_KEY) ?? "[]") as unknown[];
    list.push({ ...b, id: Math.random().toString(36).slice(2, 10) });
    localStorage.setItem(SITE_BOOKINGS_KEY, JSON.stringify(list.slice(-50)));
  } catch {
    // privater Modus: dann eben nicht
  }
}

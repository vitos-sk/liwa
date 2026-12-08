/**
 * Stammdaten des Salons. Eine einzige Quelle für Name, Adresse und Telefon (NAP):
 * Seite, JSON-LD, Footer und E-Mails lesen alle von hier, damit die Daten überall identisch sind.
 */
export const SALON = {
  name: "LIWA Friseur & Kosmetik",
  shortName: "LIWA",
  slogan: "Eleganz. Stil. Perfektion.",
  phone: "0761 48981193",
  phoneHref: "tel:+4976148981193",
  phoneE164: "+49 761 48981193",
  street: "Zähringer Str. 36",
  zip: "79108",
  city: "Freiburg im Breisgau",
  district: "Freiburg-Zähringen",
  region: "Baden-Württemberg",
  country: "DE",
  mapsUrl: "https://maps.google.com/maps?cid=12847892015947204395",
  instagram: "https://www.instagram.com/liwafriseurteam/",
  instagramHandle: "@liwafriseurteam",
  rating: { value: 4.4, count: 233 },
  timeZone: "Europe/Berlin",
  /** Wie viele Termine parallel möglich sind (Plätze/Stühle). [уточнить] beim Salon */
  capacity: 2,
} as const;

export type DayHours = { open: string; close: string } | null;

/** Öffnungszeiten, Index = Wochentag (0 = Sonntag). */
export const OPENING_HOURS: readonly DayHours[] = [
  null,
  { open: "09:00", close: "18:00" },
  { open: "09:00", close: "18:00" },
  { open: "09:00", close: "18:00" },
  { open: "09:00", close: "18:00" },
  { open: "09:00", close: "18:00" },
  { open: "09:00", close: "18:00" },
];

export const WEEKDAYS = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"] as const;

export const WEEKDAYS_SHORT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"] as const;


/** Solange der Salon nicht zugestimmt hat: Entwurf, nicht indexieren. */
export const IS_DRAFT = process.env.NEXT_PUBLIC_SITE_DRAFT !== "false";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

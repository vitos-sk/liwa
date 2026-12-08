/**
 * Leistungen und Preise. Alle Preise sind BEISPIELPREISE (Markt Freiburg),
 * bis der Salon echte Preise liefert. Dauer ebenfalls geschätzt.
 */
export type Service = {
  id: string;
  name: string;
  /** Kurzer Zusatz unter dem Namen */
  detail?: string;
  durationMin: number;
  /** Preis "ab" in Euro; null = auf Anfrage */
  priceFrom: number | null;
  /** Im Online-Termin wählbar */
  bookable: boolean;
};

export type ServiceGroup = { title: string; services: Service[] };

export const SERVICE_GROUPS: ServiceGroup[] = [
  {
    title: "Haarschnitt",
    services: [
      {
        id: "damen-wsf",
        name: "Damen",
        detail: "Waschen, Schneiden, Föhnen",
        durationMin: 60,
        priceFrom: 44,
        bookable: true,
      },
      {
        id: "herren",
        name: "Herren",
        detail: "Waschen, Schneiden, Styling",
        durationMin: 30,
        priceFrom: 25,
        bookable: true,
      },
      { id: "kinder", name: "Kinder", detail: "bis 12 Jahre", durationMin: 30, priceFrom: 15, bookable: true },
    ],
  },
  {
    title: "Farbe",
    services: [
      { id: "balayage", name: "Balayage", detail: "inkl. Glossing", durationMin: 180, priceFrom: 120, bookable: true },
      {
        id: "coloration",
        name: "Coloration",
        detail: "Ansatz oder komplett",
        durationMin: 90,
        priceFrom: 55,
        bookable: true,
      },
    ],
  },
  {
    title: "Barber",
    services: [
      { id: "bart", name: "Bart", detail: "Konturen & Pflege", durationMin: 20, priceFrom: 12, bookable: true },
      { id: "fade-bart", name: "Fade & Bart", durationMin: 50, priceFrom: 35, bookable: true },
    ],
  },
  {
    title: "Kosmetik & Braut",
    services: [
      {
        id: "microblading",
        name: "Microblading",
        detail: "inkl. Vorgespräch",
        durationMin: 120,
        priceFrom: 250,
        bookable: true,
      },
      {
        id: "braut",
        name: "Brautstyling",
        detail: "Frisur & Make-up, mit Probetermin",
        durationMin: 120,
        priceFrom: null,
        bookable: false,
      },
    ],
  },
];

export const ALL_SERVICES: Service[] = SERVICE_GROUPS.flatMap((g) => g.services);

/** Die häufigsten Leistungen zuerst: so bleibt die Wahl im Widget kurz. */
export const BOOKING_SERVICES: Service[] = ["damen-wsf", "herren", "balayage", "bart", "kinder", "microblading"].map(
  (id) => ALL_SERVICES.find((s) => s.id === id)!,
);

export function getService(id: string): Service | undefined {
  return ALL_SERVICES.find((s) => s.id === id);
}

export function formatPrice(s: Pick<Service, "priceFrom">): string {
  return s.priceFrom === null ? "auf Anfrage" : `ab ${s.priceFrom} €`;
}

export function formatDuration(min: number): string {
  if (min < 60) return `${min} Min.`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} Std. ${m} Min.` : `${h} Std.`;
}

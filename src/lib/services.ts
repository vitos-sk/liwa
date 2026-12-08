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
export const FEATURED_IDS = ["damen-wsf", "herren", "balayage", "bart", "kinder", "microblading"];

export const BOOKING_SERVICES: Service[] = FEATURED_IDS.map((id) => ALL_SERVICES.find((s) => s.id === id)!);

export function getService(id: string, list: Service[] = ALL_SERVICES): Service | undefined {
  return list.find((s) => s.id === id);
}

/** Änderungen aus der Verwaltung (Tabelle service_overrides). */
export type ServiceOverride = {
  service_id: string;
  price_from: number | null;
  duration_min: number | null;
  bookable: boolean | null;
  hidden: boolean;
};

/** Standardwerte + Änderungen aus der Verwaltung. Ausgeblendete Leistungen fallen weg. */
export function applyOverrides(overrides: ServiceOverride[], groups: ServiceGroup[] = SERVICE_GROUPS): ServiceGroup[] {
  const byId = new Map(overrides.map((o) => [o.service_id, o]));
  return groups
    .map((g) => ({
      title: g.title,
      services: g.services.flatMap((s) => {
        const o = byId.get(s.id);
        if (!o) return [s];
        if (o.hidden) return [];
        return [
          {
            ...s,
            priceFrom: o.price_from ?? s.priceFrom,
            durationMin: o.duration_min ?? s.durationMin,
            bookable: o.bookable ?? s.bookable,
          },
        ];
      }),
    }))
    .filter((g) => g.services.length > 0);
}

/** Für das Widget: oft gebuchte Leistungen zuerst, der Rest hinter "weitere". */
export function splitForBooking(groups: ServiceGroup[]) {
  const all = groups.flatMap((g) => g.services).filter((s) => s.bookable);
  const featured = FEATURED_IDS.flatMap((id) => all.filter((s) => s.id === id));
  return { featured, more: all.filter((s) => !featured.includes(s)) };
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

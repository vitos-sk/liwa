/**
 * Echte Google-Bewertungen, wörtlich übernommen (Quelle: Google).
 * Nur echte Texte eintragen. Solange die Liste leer ist, zeigt die Seite die
 * häufig gelobten Punkte aus den Bewertungen statt erfundener Zitate.
 *
 * Beispiel:
 *   { author: "Anna K.", text: "…", rating: 5 },
 */
export type Review = { author: string; text: string; rating: 1 | 2 | 3 | 4 | 5 };

export const REVIEWS: Review[] = [];

/** Was Kunden in den Google-Bewertungen am häufigsten loben (Stand 08.12.2026). */
export const HIGHLIGHTS = ["Herzliches Team", "Toll mit Kindern", "Präzise Schnitte"] as const;

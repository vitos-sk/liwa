/**
 * Bewertungen. Drei Quellen, ehrlich gekennzeichnet:
 *  - "google":   echte Google-Bewertungen über die Places API (GOOGLE_PLACES_API_KEY + GOOGLE_PLACE_ID)
 *  - "website":  über das Formular abgegeben und vom Salon freigegeben
 *  - "beispiel": Platzhalter, solange keine echten Bewertungen verbunden sind (klar als Beispiel markiert)
 */
export type ReviewSource = "google" | "website" | "beispiel";

export type Review = {
  id: string;
  author: string;
  rating: number;
  text: string;
  /** z. B. "vor 2 Wochen" oder ISO-Datum */
  when: string | null;
  source: ReviewSource;
  /** Link zum Original (Google) */
  url?: string;
  photo?: string | null;
};

/** Was Kunden in den Google-Bewertungen am häufigsten loben (Stand 08.12.2026). */
export const HIGHLIGHTS = ["Herzliches Team", "Toll mit Kindern", "Präzise Schnitte"] as const;

/** Platzhalter für den Entwurf. Keine Namen, keine erfundenen Zitate echter Personen. */
export const SAMPLE_REVIEWS: Review[] = [
  {
    id: "b1",
    author: "Beispiel",
    rating: 5,
    text: "Hier erscheinen die echten Google-Bewertungen des Salons, automatisch und immer aktuell.",
    when: null,
    source: "beispiel",
  },
  {
    id: "b2",
    author: "Beispiel",
    rating: 5,
    text: "Neue Bewertungen über das Formular erscheinen nach Freigabe durch das Team, gekennzeichnet als „Website“.",
    when: null,
    source: "beispiel",
  },
  {
    id: "b3",
    author: "Beispiel",
    rating: 5,
    text: "Sterne, Text, Name und Datum, ruhig gesetzt im Stil der Seite. Längere Texte lassen sich aufklappen.",
    when: null,
    source: "beispiel",
  },
];

/** Link zum Schreiben einer Google-Bewertung (mit Place ID direkt das Formular, sonst der Maps-Eintrag). */
export function googleReviewUrl(placeId: string | undefined, mapsUrl: string) {
  return placeId ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}` : mapsUrl;
}

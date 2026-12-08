import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CONTENT_TAG } from "./content";
import { createAdminClient } from "./supabase/admin";
import type { Review } from "./reviews";

export const GOOGLE_PLACE_ID = process.env.GOOGLE_PLACE_ID;
const GOOGLE_KEY = process.env.GOOGLE_PLACES_API_KEY;

export type GoogleData = { rating: number; count: number; reviews: Review[]; url: string | null } | null;

type PlacesResponse = {
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  reviews?: {
    name: string;
    rating: number;
    text?: { text: string };
    originalText?: { text: string };
    relativePublishTimeDescription?: string;
    authorAttribution?: { displayName?: string; photoUri?: string };
    googleMapsUri?: string;
  }[];
};

/**
 * Echte Google-Bewertungen (Places API, neueste fünf, deutsch). Alle 6 Stunden frisch.
 * Ohne Schlüssel: null (dann zeigt die Seite Beispiele, klar gekennzeichnet).
 */
export async function getGoogleReviews(): Promise<GoogleData> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: 86400 });
  if (!GOOGLE_KEY || !GOOGLE_PLACE_ID) return null;
  try {
    const res = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(GOOGLE_PLACE_ID)}?languageCode=de`,
      {
        headers: {
          "X-Goog-Api-Key": GOOGLE_KEY,
          "X-Goog-FieldMask": "rating,userRatingCount,googleMapsUri,reviews",
        },
      },
    );
    if (!res.ok) {
      console.error("[google] places", res.status);
      return null;
    }
    const d = (await res.json()) as PlacesResponse;
    return {
      rating: d.rating ?? 0,
      count: d.userRatingCount ?? 0,
      url: d.googleMapsUri ?? null,
      reviews: (d.reviews ?? [])
        .filter((r) => (r.text?.text ?? r.originalText?.text ?? "").trim().length > 0)
        .map((r) => ({
          id: r.name,
          author: r.authorAttribution?.displayName ?? "Google-Nutzer",
          rating: r.rating,
          text: (r.text?.text ?? r.originalText?.text ?? "").trim(),
          when: r.relativePublishTimeDescription ?? null,
          source: "google" as const,
          url: r.googleMapsUri,
          photo: r.authorAttribution?.photoUri ?? null,
        })),
    };
  } catch (e) {
    console.error("[google] places", e);
    return null;
  }
}

/** Freigegebene Bewertungen aus dem Formular (ohne E-Mail). */
export async function getWebsiteReviews(limit = 12): Promise<Review[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("hours");
  const db = createAdminClient();
  if (!db) return [];
  const { data } = await db
    .from("reviews")
    .select("id, name, rating, text, created_at")
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map((r) => ({
    id: r.id,
    author: r.name,
    rating: r.rating,
    text: r.text,
    when: r.created_at,
    source: "website" as const,
  }));
}

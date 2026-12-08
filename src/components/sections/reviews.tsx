import { getGoogleReviews, getWebsiteReviews, GOOGLE_PLACE_ID } from "@/lib/reviews-server";
import { googleReviewUrl, SAMPLE_REVIEWS } from "@/lib/reviews";
import { SALON } from "@/lib/site";
import { ReviewsView } from "./reviews-view";

/**
 * Bewertungen: echte Google-Bewertungen (wenn verbunden) + freigegebene Website-Bewertungen.
 * Ohne Verbindung: Beispiele, klar gekennzeichnet. Darunter das Formular für neue Bewertungen.
 */
export async function Reviews({ index = "03" }: { index?: string }) {
  const [google, website] = await Promise.all([getGoogleReviews(), getWebsiteReviews()]);
  const reviews = [...website, ...(google?.reviews ?? [])];

  return (
    <ReviewsView
      index={index}
      rating={google?.rating || SALON.rating.value}
      count={google?.count || SALON.rating.count}
      reviews={reviews.length ? reviews : SAMPLE_REVIEWS}
      googleUrl={google?.url ?? SALON.mapsUrl}
      writeGoogleUrl={googleReviewUrl(GOOGLE_PLACE_ID, SALON.mapsUrl)}
      connected={Boolean(google)}
    />
  );
}

import { OPENING_HOURS, SALON, SITE_URL } from "@/lib/site";

const DAY_SCHEMA = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/**
 * LocalBusiness-Markup (HairSalon). Gleiche NAP-Daten wie überall auf der Seite:
 * so kann Google Name, Adresse und Telefon eindeutig zuordnen.
 */
export function JsonLd() {
  const hours = OPENING_HOURS.flatMap((h, i) =>
    h ? [{ "@type": "OpeningHoursSpecification", dayOfWeek: DAY_SCHEMA[i], opens: h.open, closes: h.close }] : [],
  );

  const data = {
    "@context": "https://schema.org",
    "@type": "HairSalon",
    "@id": `${SITE_URL}/#salon`,
    name: SALON.name,
    slogan: SALON.slogan,
    url: SITE_URL,
    telephone: SALON.phoneE164,
    priceRange: "€€",
    address: {
      "@type": "PostalAddress",
      streetAddress: SALON.street,
      postalCode: SALON.zip,
      addressLocality: SALON.city,
      addressRegion: SALON.region,
      addressCountry: SALON.country,
    },
    areaServed: ["Freiburg-Zähringen", "Freiburg im Breisgau", "Gundelfingen"],
    openingHoursSpecification: hours,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: SALON.rating.value,
      reviewCount: SALON.rating.count,
    },
    hasMap: SALON.mapsUrl,
    sameAs: [SALON.instagram],
    potentialAction: {
      "@type": "ReserveAction",
      target: `${SITE_URL}/#termin`,
      name: "Termin buchen",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

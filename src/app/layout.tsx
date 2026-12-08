import type { Metadata, Viewport } from "next";
import { Great_Vibes, Instrument_Sans, Instrument_Serif } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { MotionProvider } from "@/components/motion";
import { Toaster } from "@/components/toast";
import { IS_DRAFT, SALON, SITE_URL } from "@/lib/site";
import "./globals.css";

// next/font lädt die Schriften beim Build und liefert sie von der eigenen Domain aus:
// keine Verbindung zu Google beim Besucher (DSGVO).
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument-sans", display: "swap" });
const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-great-vibes",
  display: "swap",
});

const description =
  "LIWA Friseur & Kosmetik in Freiburg-Zähringen: Damen- und Herrenhaarschnitte, Balayage, Barber, Brautstyling und Kosmetik. Termin online buchen, rund um die Uhr.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SALON.name} · Friseur in Freiburg-Zähringen`,
    template: `%s · ${SALON.shortName}`,
  },
  description,
  applicationName: SALON.name,
  openGraph: {
    type: "website",
    locale: "de_DE",
    siteName: SALON.name,
    title: `${SALON.name} · ${SALON.slogan}`,
    description,
  },
  robots: IS_DRAFT ? { index: false, follow: false } : { index: true, follow: true },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#F4EFE7",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${serif.variable} ${sans.variable} ${greatVibes.variable}`}>
      <body>
        <MotionProvider>
          {children}
          <Toaster />
        </MotionProvider>
        <Analytics />
      </body>
    </html>
  );
}

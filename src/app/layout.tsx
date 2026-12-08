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

/**
 * Winziger Observer ohne React: setzt data-in auf .reveal-Elemente, sobald sie ins Bild kommen.
 * Läuft vor der Hydration, beobachtet auch später gerenderte Elemente. React fasst data-in nie an.
 */
const REVEAL_SCRIPT = `(function(){var d=document.documentElement;d.setAttribute("data-js","");if(!("IntersectionObserver" in window)){d.removeAttribute("data-js");return}var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.setAttribute("data-in","");io.unobserve(e.target)}})},{rootMargin:"0px 0px -10% 0px"});function scan(n){if(n.nodeType!==1)return;if(n.classList.contains("reveal")&&!n.hasAttribute("data-in"))io.observe(n);n.querySelectorAll&&n.querySelectorAll(".reveal:not([data-in])").forEach(function(x){io.observe(x)})}function start(){scan(document.body);new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(scan)})}).observe(document.body,{childList:true,subtree:true})}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start()})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${serif.variable} ${sans.variable} ${greatVibes.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: REVEAL_SCRIPT }} />
      </head>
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

import type { Metadata } from "next";
import { SimplePage } from "@/components/legal-page";
import { SALON } from "@/lib/site";

export const metadata: Metadata = { title: "Impressum" };

/** Vorlage nach § 5 DDG. Markierte Angaben muss der Salon vor dem Livegang liefern. */
export default function Impressum() {
  return (
    <SimplePage title="Impressum">
      <p>
        <mark>Entwurf: Angaben des Inhabers werden vor Veröffentlichung ergänzt.</mark>
      </p>

      <h2>Angaben gemäß § 5 DDG</h2>
      <p>
        {SALON.name}
        <br />
        Inhaber: <mark>[Vor- und Nachname]</mark>
        <br />
        {SALON.street}
        <br />
        {SALON.zip} {SALON.city}
      </p>

      <h2>Kontakt</h2>
      <p>
        Telefon: {SALON.phone}
        <br />
        E-Mail: <mark>[E-Mail-Adresse]</mark>
      </p>

      <h2>Umsatzsteuer</h2>
      <p>
        Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: <mark>[USt-IdNr., falls vorhanden]</mark>
      </p>

      <h2>Berufsrechtliche Angaben</h2>
      <p>
        Eintragung in die Handwerksrolle der Handwerkskammer Freiburg, Betriebsnummer <mark>[Nr.]</mark>
        <br />
        Berufsbezeichnung: Friseur/in (verliehen in der Bundesrepublik Deutschland)
      </p>

      <h2>Verbraucherstreitbeilegung</h2>
      <p>
        Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer
        Verbraucherschlichtungsstelle teilzunehmen.
      </p>
    </SimplePage>
  );
}

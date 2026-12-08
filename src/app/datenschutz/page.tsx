import type { Metadata } from "next";
import { SimplePage } from "@/components/legal-page";
import { SALON } from "@/lib/site";

export const metadata: Metadata = { title: "Datenschutz" };

/**
 * Datenschutzerklärung (Entwurf). Beschreibt genau die Dienste, die diese Seite nutzt.
 * Vor dem Livegang juristisch prüfen lassen.
 */
export default function Datenschutz() {
  return (
    <SimplePage title="Datenschutz">
      <p>
        <mark>Entwurf: vor Veröffentlichung juristisch prüfen.</mark>
      </p>

      <h2>Verantwortlicher</h2>
      <p>
        {SALON.name}, Inhaber <mark>[Name]</mark>, {SALON.street}, {SALON.zip} {SALON.city}, Telefon {SALON.phone},
        E-Mail <mark>[E-Mail]</mark>.
      </p>

      <h2>Kurz gesagt</h2>
      <ul>
        <li>Keine Cookies für Werbung oder Tracking, daher auch kein Cookie-Banner.</li>
        <li>Schriften liegen auf unserem eigenen Server, es wird keine Verbindung zu Google Fonts aufgebaut.</li>
        <li>Ihre Termindaten nutzen wir ausschließlich für Ihren Termin.</li>
      </ul>

      <h2>Hosting</h2>
      <p>
        Die Website wird bei Vercel Inc. (440 N Barranca Ave #4133, Covina, CA 91723, USA) gehostet. Beim Aufruf werden
        technisch notwendige Daten (IP-Adresse, Zeitpunkt, aufgerufene Seite, Browser) verarbeitet, um die Seite
        auszuliefern und vor Angriffen zu schützen (Art. 6 Abs. 1 lit. f DSGVO). Mit Vercel besteht ein
        Auftragsverarbeitungsvertrag; die Übermittlung in die USA stützt sich auf das EU-US Data Privacy Framework.
      </p>

      <h2>Reichweitenmessung</h2>
      <p>
        Wir nutzen Vercel Web Analytics. Es werden keine Cookies gesetzt und keine Nutzerprofile gebildet; Besuche
        werden nur anonymisiert und zusammengefasst gezählt (Art. 6 Abs. 1 lit. f DSGVO).
      </p>

      <h2>Online-Terminbuchung</h2>
      <p>
        Wenn Sie online einen Termin buchen, verarbeiten wir Leistung, Datum, Uhrzeit, Ihren Namen, Ihre Telefonnummer
        und, falls angegeben, Ihre E-Mail-Adresse. Zweck ist die Durchführung des Termins (Art. 6 Abs. 1 lit. b DSGVO).
        Die Daten werden bei Supabase Inc. auf Servern in Frankfurt am Main (EU) gespeichert und sechs Monate nach dem
        Termin automatisch gelöscht. Bestätigungen per E-Mail versenden wir über Resend (Resend Inc., USA, EU-US Data
        Privacy Framework). Mit beiden Anbietern bestehen Auftragsverarbeitungsverträge.
      </p>
      <p>
        Haben Sie eine E-Mail-Adresse angegeben, erinnern wir Sie am Vortag einmal an den Termin und senden Ihnen einen
        persönlichen Link, mit dem Sie ihn verschieben oder stornieren können. Der Link ist geheim; bitte geben Sie ihn
        nicht weiter.
      </p>

      <h2>Warteliste</h2>
      <p>
        Tragen Sie sich für einen ausgebuchten Tag auf die Warteliste ein, speichern wir Ihre E-Mail-Adresse, den
        Wunschtag und die Leistung, um Sie einmalig zu benachrichtigen, wenn ein Platz frei wird (Art. 6 Abs. 1 lit. b
        DSGVO). Der Eintrag wird spätestens einen Tag nach dem Wunschtag automatisch gelöscht.
      </p>

      <h2>Bewertungen</h2>
      <p>
        Wenn Sie über das Formular eine Bewertung abgeben, speichern wir Vorname, E-Mail-Adresse, Sterne und Text.
        Vorname, Sterne und Text werden nach Prüfung auf dieser Website veröffentlicht, die E-Mail-Adresse nie; sie
        dient nur für Rückfragen (Art. 6 Abs. 1 lit. a DSGVO, Einwilligung beim Absenden). Sie können die Löschung
        jederzeit verlangen. Bewertungen von Google werden über die Google Places API geladen und mit Quelle angezeigt.
      </p>

      <h2 id="karte">Google Maps</h2>
      <p>
        Die Karte wird erst geladen, wenn Sie auf „Karte anzeigen“ klicken. Erst dann werden Daten (u. a. Ihre
        IP-Adresse) an Google Ireland Ltd., Gordon House, Barrow Street, Dublin 4, Irland übertragen (Art. 6 Abs. 1 lit.
        a DSGVO). Links zu Google Maps und Instagram öffnen die jeweiligen Seiten; dort gelten deren
        Datenschutzbestimmungen.
      </p>

      <h2>Ihre Rechte</h2>
      <p>
        Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit
        und Widerspruch (Art. 15–21 DSGVO) sowie das Recht, eine erteilte Einwilligung jederzeit zu widerrufen. Sie
        können sich außerdem beim Landesbeauftragten für den Datenschutz und die Informationsfreiheit Baden-Württemberg
        beschweren.
      </p>
    </SimplePage>
  );
}

# LIWA Friseur & Kosmetik: Website mit Online-Termin

Design-Entwurf für LIWA in Freiburg-Zähringen. Prinzip: **„Weniger, aber besser“**. Ein Ziel pro Bildschirm: *Termin buchen*.

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, Cache Components) · React 19 · TypeScript |
| Styles | Tailwind CSS v4, Design-Tokens in `src/app/globals.css` |
| Motion | `motion` (Framer Motion), respektiert „Bewegung reduzieren“ |
| Schriften | Instrument Serif + Instrument Sans, Great Vibes nur im Logo. Selbst gehostet über `next/font` (DSGVO) |
| Daten | Supabase (Postgres, Frankfurt) · Server Actions + Zod |
| E-Mail | Resend |
| Hosting | Vercel · Vercel Analytics (ohne Cookies) |
| Tests | Vitest (Terminlogik) · Playwright (Buchung End-to-End) |

## Start

```bash
npm install
npm run dev          # http://localhost:3000
npm run check        # Typen + Lint + Unit-Tests
npm run build && npm run test:e2e
```

Ohne `.env.local` läuft alles im **Demo-Modus**: Der Online-Termin funktioniert komplett, speichert aber nichts.

## Struktur

```
src/
  app/
    page.tsx              Startseite (vorgerendert, Inhalte aus der Verwaltung gecacht)
    actions.ts            Server Actions: Buchung, Warteliste (Validierung, Anti-Spam, Mails)
    api/availability/     freie Uhrzeiten + nächster freier Termin (nur Zeiten, keine Kundendaten)
    api/cron/reminders/   Erinnerung am Vortag (Vercel Cron, CRON_SECRET)
    termin/verwalten/     Link aus der E-Mail: Termin verschieben oder stornieren
    aktuelles/            Neuigkeiten (aus der Verwaltung)
    admin/                Verwaltung: Termine, Warteliste, Leistungen & Preise, Aktuelles, Hinweis
    impressum/ datenschutz/
  components/
    booking/              Buchungs-Widget (zugeklappt → 3 Schritte), Warteliste, .ics-Export
    sections/             Abschnitte der Startseite
    nav.tsx               Anker-Navigation, Menü fürs Handy
    phone-link.tsx toast.tsx  Telefonnummer kopieren + Meldung
  lib/
    site.ts               Stammdaten (NAP), Öffnungszeiten, Kapazität
    services.ts           Leistungen & Beispielpreise (Verwaltung kann überschreiben)
    content.ts            Inhalte aus Supabase ("use cache", updateTag beim Speichern)
    slots.ts time.ts      Terminlogik, Zeitzone Europe/Berlin (getestet, inkl. Zeitumstellung)
    bookings.ts email.ts notify.ts  Serverlogik: Buchen, Umbuchen, Warteliste, Erinnerungen
public/photos/            Symbolbilder (CC0, siehe CREDITS.md) bis eigene Fotos kommen
supabase/migrations/      Schema, RLS, Doppelbuchungs-Schutz, Warteliste, Inhalte
```

## Verwaltung

**Demo (Standard, auch in Produktion):** `/admin`, Benutzer `demo`, Passwort `demo`. Läuft ohne Datenbank: Startdaten aus
`src/data/demo-admin.json`, alle Änderungen bleiben im Browser (Button „Zurücksetzen“). Buchungen, die man auf der
Website macht, erscheinen sofort in der Demo-Verwaltung, der Hinweis-Banner erscheint auf der Website.

**Live (wenn der Salon übernimmt):** Vercel-Variable `ADMIN_MODE=live` setzen und Supabase verbinden. Dann Anmeldung mit
Benutzer `team` und Passwort (unter Einstellungen änderbar); alles wirkt sofort auf der Website.

- **Termine**: Übersicht 21 Tage, stornieren/wiederherstellen, telefonische Termine eintragen, Schließtage
- **Warteliste**: wer auf einen frei werdenden Platz wartet (Benachrichtigung läuft automatisch)
- **Leistungen**: Preise, Dauer, online buchbar, ausblenden; sofort live
- **Aktuelles**: Beiträge schreiben, Bild wählen, veröffentlichen
- **Einstellungen**: Hinweis-Banner oben auf der Seite, Passwort

## Online gehen

1. **Supabase**: Projekt `liwa` (eu-central-1) ist angelegt, Migrationen sind eingespielt, pg_cron löscht alte Daten.
2. **Vercel**: Repo importiert. Unter *Storage → Connect Database → Supabase* das Projekt `liwa` verbinden (setzt alle Schlüssel). Zusätzlich `CRON_SECRET` setzen.
3. **Resend** (E-Mails): Domain verifizieren, `RESEND_API_KEY`, `RESEND_FROM`, `SALON_NOTIFY_EMAIL` setzen. Ohne Resend funktioniert alles, nur ohne Mails.
4. Nach Zustimmung des Salons: `NEXT_PUBLIC_SITE_DRAFT=false` (entfernt Entwurfs-Hinweis, erlaubt Indexierung).

## Vor dem Livegang vom Salon benötigt

- Echte Preise und Dauer (direkt in der Verwaltung), Anzahl paralleler Plätze (`SALON.capacity`)
- Eigene Fotos mit Freigabe → ersetzen `public/photos/*`
- 3 echte Google-Bewertungen wörtlich → `src/lib/reviews.ts` (dann erscheint das Laufband)
- Impressum: Inhaber, E-Mail, USt-IdNr., Handwerkskammer-Nr.
- Nächste Straßenbahn-Haltestelle

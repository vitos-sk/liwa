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
    page.tsx              Startseite (statisch vorgerendert)
    actions.ts            Server Action: Buchung (Validierung, Anti-Spam, Insert, Mails)
    api/availability/     freie Uhrzeiten (nur Zeiten, keine Kundendaten)
    admin/                Verwaltung für den Salon (Login per E-Mail-Link)
    termin/stornieren/    Storno-Link für Kunden
    impressum/ datenschutz/
  components/
    booking/              Buchungs-Widget (3 Schritte) + .ics-Export
    sections/             Abschnitte der Startseite
  lib/
    site.ts               Stammdaten (NAP), Öffnungszeiten, Kapazität
    services.ts           Leistungen & Beispielpreise
    slots.ts time.ts      Terminlogik, Zeitzone Europe/Berlin (getestet, inkl. Zeitumstellung)
    bookings.ts email.ts  Serverlogik
supabase/migrations/      Schema, RLS, Doppelbuchungs-Schutz
```

## Online gehen

1. **Supabase**: Projekt in `eu-central-1` anlegen, `supabase/migrations/*.sql` ausführen. Mitarbeiter in *Auth → Users* einladen und in `public.staff` eintragen. Optional pg_cron für `purge_old_bookings()`.
2. **Resend**: Domain verifizieren.
3. **Vercel**: Repo importieren, Variablen aus `.env.example` setzen, Region `fra1`.
4. Nach Zustimmung des Salons: `NEXT_PUBLIC_SITE_DRAFT=false` (entfernt Entwurfs-Hinweis, erlaubt Indexierung).

## Vor dem Livegang vom Salon benötigt

- Echte Preise und Dauer (`src/lib/services.ts`), Anzahl paralleler Plätze (`SALON.capacity`)
- Fotos mit Freigabe (Vorher/Nachher) → `Photo src=…`
- 3 echte Google-Bewertungen wörtlich → `src/lib/reviews.ts` (dann erscheint das Laufband)
- Impressum: Inhaber, E-Mail, USt-IdNr., Handwerkskammer-Nr.
- Nächste Straßenbahn-Haltestelle

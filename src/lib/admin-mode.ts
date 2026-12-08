/**
 * Verwaltung: "demo" (Standard) läuft ohne Datenbank mit Startdaten aus src/data/demo-admin.json,
 * Änderungen bleiben im Browser. "live" nutzt Supabase (Termine, E-Mails, Inhalte auf der Website).
 * Umschalten über die Umgebungsvariable ADMIN_MODE=live, sobald der Salon die Seite übernimmt.
 */
export const ADMIN_LIVE = process.env.ADMIN_MODE === "live";

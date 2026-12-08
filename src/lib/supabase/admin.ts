import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";

const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;

/** Online-Buchung speichert wirklich (sonst Demo-Modus). */
export const isBookingLive = Boolean(SUPABASE_URL && SERVICE_KEY);

/**
 * Server-Client mit Service Role. Umgeht RLS, darf daher NIE im Browser landen.
 * Für die öffentliche Buchung, Umbuchung, Warteliste, Erinnerungen und das Lesen der Inhalte.
 */
export function createAdminClient(): SupabaseClient | null {
  if (!SUPABASE_URL || !SERVICE_KEY) return null;
  return createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./env";

/** Supabase-Client mit der Sitzung des eingeloggten Mitarbeiters (RLS greift). */
export async function createSessionClient() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  const cookieStore = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // In Server Components nicht setzbar; der Proxy erneuert die Sitzung.
        }
      },
    },
  });
}

/** Aktueller Mitarbeiter oder null. */
export async function getStaff() {
  const supabase = await createSessionClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;
  const { data: staff } = await supabase.from("staff").select("name").eq("user_id", userId).maybeSingle();
  return staff ? { supabase, userId, name: staff.name as string, email: data.claims.email as string } : null;
}

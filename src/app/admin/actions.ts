"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { createSessionClient, getStaff } from "@/lib/supabase/server";
import { berlinToInstant, addDays, isValidDate } from "@/lib/time";

/** Jede Aktion prüft selbst, ob ein Mitarbeiter eingeloggt ist. */
async function requireStaff() {
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  return staff;
}

export async function cancelBookingAction(formData: FormData) {
  const { supabase } = await requireStaff();
  const id = z.uuid().parse(formData.get("id"));
  await supabase.from("bookings").update({ status: "cancelled" }).eq("id", id);
  revalidatePath("/admin");
}

export async function restoreBookingAction(formData: FormData) {
  const { supabase } = await requireStaff();
  const id = z.uuid().parse(formData.get("id"));
  // Kann an der Exclusion-Constraint scheitern, wenn der Platz inzwischen vergeben ist. Dann bleibt sie storniert.
  await supabase.from("bookings").update({ status: "confirmed" }).eq("id", id);
  revalidatePath("/admin");
}

const closureSchema = z.object({
  from: z.string().refine(isValidDate),
  to: z.string().refine(isValidDate),
  reason: z.string().trim().max(80).optional(),
});

/** Ganze Tage schließen (Urlaub, Feiertag, Fortbildung). */
export async function addClosureAction(formData: FormData) {
  const { supabase } = await requireStaff();
  const parsed = closureSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { from, to, reason } = parsed.data;
  const [start, end] = from <= to ? [from, to] : [to, from];
  await supabase.from("closures").insert({
    starts_at: berlinToInstant(start, 0).toISOString(),
    ends_at: berlinToInstant(addDays(end, 1), 0).toISOString(),
    reason: reason || null,
  });
  revalidatePath("/admin");
}

export async function deleteClosureAction(formData: FormData) {
  const { supabase } = await requireStaff();
  const id = z.uuid().parse(formData.get("id"));
  await supabase.from("closures").delete().eq("id", id);
  revalidatePath("/admin");
}

export async function signOutAction() {
  const supabase = await createSessionClient();
  await supabase?.auth.signOut();
  redirect("/admin/login");
}

export type LoginState = { status: "idle" | "sent" | "error"; message?: string };

export async function sendMagicLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = z.email().safeParse(
    String(formData.get("email") ?? "")
      .trim()
      .toLowerCase(),
  );
  if (!email.success) return { status: "error", message: "Bitte eine gültige E-Mail angeben." };

  const supabase = await createSessionClient();
  if (!supabase) return { status: "error", message: "Supabase ist noch nicht verbunden." };

  const h = await headers();
  const origin = h.get("origin") ?? `https://${h.get("host")}`;
  // Nur bestehende Konten (vom Inhaber angelegt), keine Selbstregistrierung.
  const { error } = await supabase.auth.signInWithOtp({
    email: email.data,
    options: { shouldCreateUser: false, emailRedirectTo: `${origin}/admin/auth/callback` },
  });
  // Gleiche Antwort, ob Konto existiert oder nicht: verrät keine Adressen.
  if (error && error.status !== 400 && error.status !== 422) {
    return { status: "error", message: "Das hat nicht geklappt. Bitte später erneut versuchen." };
  }
  return { status: "sent" };
}

"use server";

import { after } from "next/server";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSessionClient, getStaff } from "@/lib/supabase/server";
import { CONTENT_TAG, getResolvedService } from "@/lib/content";
import { notifyFreedDay } from "@/lib/notify";
import { ALL_SERVICES, getService } from "@/lib/services";
import { PHOTO_LIBRARY } from "@/lib/photos";
import { SALON } from "@/lib/site";
import { berlinToInstant, addDays, isValidDate, toBerlin, toMinutes } from "@/lib/time";
import type { FormResult } from "./_components/form";

/** Jede Aktion prüft selbst, ob ein Mitarbeiter eingeloggt ist. */
async function requireStaff() {
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  return staff;
}

const ok = (message: string): FormResult => ({ ok: true, message, at: Date.now() });
const fail = (message: string): FormResult => ({ ok: false, message, at: Date.now() });

/* ───────────────────────── Termine ───────────────────────── */

export async function cancelBookingAction(_p: FormResult, formData: FormData): Promise<FormResult> {
  const { supabase } = await requireStaff();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return fail("Ungültiger Termin.");
  const { data, error } = await supabase
    .from("bookings")
    .update({ status: "cancelled" })
    .eq("id", id.data)
    .select("starts_at");
  if (error || !data?.length) return fail("Konnte nicht storniert werden.");
  const day = toBerlin(new Date(data[0].starts_at)).date;
  after(() => notifyFreedDay(day));
  revalidatePath("/admin");
  return ok("Termin storniert");
}

export async function restoreBookingAction(_p: FormResult, formData: FormData): Promise<FormResult> {
  const { supabase } = await requireStaff();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return fail("Ungültiger Termin.");
  // Scheitert an der Exclusion-Constraint, wenn der Platz inzwischen vergeben ist.
  const { error } = await supabase.from("bookings").update({ status: "confirmed" }).eq("id", id.data);
  if (error)
    return fail(
      error.code === "23P01" ? "Der Platz ist inzwischen vergeben." : "Konnte nicht wiederhergestellt werden.",
    );
  revalidatePath("/admin");
  return ok("Termin wiederhergestellt");
}

const manualSchema = z.object({
  serviceId: z.string().min(1),
  date: z.string().refine(isValidDate, { error: "Bitte ein Datum wählen." }),
  time: z.string().regex(/^\d{2}:\d{2}$/, { error: "Bitte eine Uhrzeit wählen." }),
  name: z.string().trim().min(2, { error: "Bitte einen Namen angeben." }).max(80),
  phone: z.string().trim().max(30).optional(),
});

/** Telefonischen Termin eintragen: blockiert die Zeit auch online. */
export async function addBookingAction(_p: FormResult, formData: FormData): Promise<FormResult> {
  const { supabase } = await requireStaff();
  const parsed = manualSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Bitte Angaben prüfen.");
  const { serviceId, date, time, name, phone } = parsed.data;
  const service = await getResolvedService(serviceId);
  if (!service) return fail("Unbekannte Leistung.");

  const start = berlinToInstant(date, toMinutes(time));
  const end = new Date(start.getTime() + service.durationMin * 60_000);
  for (let seat = 1; seat <= SALON.capacity; seat++) {
    const { error } = await supabase.from("bookings").insert({
      service_id: service.id,
      service_name: service.name,
      starts_at: start.toISOString(),
      ends_at: end.toISOString(),
      seat,
      customer_name: name,
      customer_phone: phone && phone.length >= 6 ? phone : "telefonisch",
      note: "im Salon eingetragen",
    });
    if (!error) {
      revalidatePath("/admin");
      return ok(`${name} eingetragen`);
    }
    if (error.code !== "23P01") return fail("Konnte nicht gespeichert werden.");
  }
  return fail("Zu dieser Zeit sind alle Plätze belegt.");
}

const closureSchema = z.object({
  from: z.string().refine(isValidDate),
  to: z.string().refine(isValidDate),
  reason: z.string().trim().max(80).optional(),
});

/** Ganze Tage schließen (Urlaub, Feiertag, Fortbildung). */
export async function addClosureAction(_p: FormResult, formData: FormData): Promise<FormResult> {
  const { supabase } = await requireStaff();
  const parsed = closureSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Bitte Von- und Bis-Datum wählen.");
  const { from, to, reason } = parsed.data;
  const [start, end] = from <= to ? [from, to] : [to, from];
  const { error } = await supabase.from("closures").insert({
    starts_at: berlinToInstant(start, 0).toISOString(),
    ends_at: berlinToInstant(addDays(end, 1), 0).toISOString(),
    reason: reason || null,
  });
  if (error) return fail("Konnte nicht gespeichert werden.");
  revalidatePath("/admin");
  return ok("Geschlossen eingetragen");
}

export async function deleteClosureAction(_p: FormResult, formData: FormData): Promise<FormResult> {
  const { supabase } = await requireStaff();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return fail("Ungültig.");
  const { data } = await supabase.from("closures").delete().eq("id", id.data).select("starts_at, ends_at");
  // Wieder offene Tage: Warteliste prüfen
  if (data?.[0]) {
    const s = toBerlin(new Date(data[0].starts_at)).date;
    const e = toBerlin(new Date(data[0].ends_at)).date;
    after(async () => {
      for (let d = s; d < e; d = addDays(d, 1)) await notifyFreedDay(d);
    });
  }
  revalidatePath("/admin");
  return ok("Entfernt");
}

/* ───────────────────────── Warteliste ───────────────────────── */

export async function deleteWaitlistAction(_p: FormResult, formData: FormData): Promise<FormResult> {
  const { supabase } = await requireStaff();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return fail("Ungültig.");
  await supabase.from("waitlist").delete().eq("id", id.data);
  revalidatePath("/admin/warteliste");
  return ok("Eintrag entfernt");
}

/* ───────────────────────── Leistungen ───────────────────────── */

const intOrNull = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number().int().min(min).max(max).nullable(),
  );

const serviceSchema = z.object({
  serviceId: z.string().refine((id) => ALL_SERVICES.some((s) => s.id === id)),
  price: intOrNull(0, 10000),
  duration: intOrNull(10, 600),
  bookable: z.string().optional(),
  hidden: z.string().optional(),
});

export async function saveServiceAction(_p: FormResult, formData: FormData): Promise<FormResult> {
  const { supabase } = await requireStaff();
  const parsed = serviceSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Preis: 0–10000 €, Dauer: 10–600 Minuten.");
  const { serviceId, price, duration, bookable, hidden } = parsed.data;
  const base = getService(serviceId)!;
  const { error } = await supabase.from("service_overrides").upsert({
    service_id: serviceId,
    price_from: price,
    duration_min: duration && duration % 5 === 0 ? duration : duration ? Math.round(duration / 5) * 5 : null,
    bookable: base.bookable === Boolean(bookable) ? null : Boolean(bookable),
    hidden: Boolean(hidden),
    updated_at: new Date().toISOString(),
  });
  if (error) return fail("Konnte nicht gespeichert werden.");
  updateTag(CONTENT_TAG);
  return ok(`${base.name} gespeichert`);
}

export async function resetServiceAction(_p: FormResult, formData: FormData): Promise<FormResult> {
  const { supabase } = await requireStaff();
  const id = String(formData.get("serviceId") ?? "");
  await supabase.from("service_overrides").delete().eq("service_id", id);
  updateTag(CONTENT_TAG);
  return ok("Auf Standard zurückgesetzt");
}

/* ───────────────────────── Aktuelles ───────────────────────── */

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "beitrag";

const postSchema = z.object({
  id: z.uuid().optional().or(z.literal("")),
  title: z.string().trim().min(2, { error: "Bitte einen Titel angeben." }).max(140),
  slug: z.string().trim().max(80).optional(),
  excerpt: z.string().trim().max(300, { error: "Kurztext: höchstens 300 Zeichen." }).optional(),
  body: z.string().max(20000).optional(),
  cover: z.string().optional(),
  published: z.string().optional(),
});

export async function savePostAction(_p: FormResult, formData: FormData): Promise<FormResult> {
  const { supabase } = await requireStaff();
  const parsed = postSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Bitte Angaben prüfen.");
  const d = parsed.data;
  const published = Boolean(d.published);
  const row = {
    title: d.title,
    slug: slugify(d.slug || d.title),
    excerpt: d.excerpt || null,
    body: d.body ?? "",
    cover: PHOTO_LIBRARY.some((p) => p.src === d.cover) ? d.cover : null,
    published,
    updated_at: new Date().toISOString(),
  };

  let id = d.id || null;
  if (id) {
    const { data: prev } = await supabase.from("posts").select("published_at").eq("id", id).maybeSingle();
    const { error } = await supabase
      .from("posts")
      .update({
        ...row,
        published_at: published ? (prev?.published_at ?? new Date().toISOString()) : (prev?.published_at ?? null),
      })
      .eq("id", id);
    if (error)
      return fail(
        error.code === "23505" ? "Diese Adresse (Slug) ist schon vergeben." : "Konnte nicht gespeichert werden.",
      );
  } else {
    const { data, error } = await supabase
      .from("posts")
      .insert({ ...row, published_at: published ? new Date().toISOString() : null })
      .select("id")
      .single();
    if (error)
      return fail(
        error.code === "23505" ? "Diese Adresse (Slug) ist schon vergeben." : "Konnte nicht gespeichert werden.",
      );
    id = data.id;
  }
  updateTag(CONTENT_TAG);
  revalidatePath("/admin/aktuelles");
  if (!d.id) redirect(`/admin/aktuelles/${id}?neu=1`);
  return ok(published ? "Gespeichert & veröffentlicht" : "Entwurf gespeichert");
}

export async function deletePostAction(_p: FormResult, formData: FormData): Promise<FormResult> {
  const { supabase } = await requireStaff();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return fail("Ungültig.");
  await supabase.from("posts").delete().eq("id", id.data);
  updateTag(CONTENT_TAG);
  redirect("/admin/aktuelles");
}

/* ───────────────────────── Einstellungen ───────────────────────── */

export async function saveSettingsAction(_p: FormResult, formData: FormData): Promise<FormResult> {
  const { supabase } = await requireStaff();
  const text = String(formData.get("announcement") ?? "")
    .trim()
    .slice(0, 200);
  const active = Boolean(formData.get("active")) && text.length > 0;
  const { error } = await supabase
    .from("site_settings")
    .update({ announcement: text || null, announcement_active: active, updated_at: new Date().toISOString() })
    .eq("id", 1);
  if (error) return fail("Konnte nicht gespeichert werden.");
  updateTag(CONTENT_TAG);
  return ok(active ? "Hinweis ist jetzt sichtbar" : "Gespeichert (Hinweis ausgeblendet)");
}

/* ───────────────────────── Anmeldung ───────────────────────── */

export async function signOutAction() {
  const supabase = await createSessionClient();
  await supabase?.auth.signOut();
  redirect("/admin/login");
}

export type LoginState = { status: "idle" | "error"; message?: string };

/** Benutzername "team" wird zu team@liwa.local ergänzt. */
export async function signInAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  let user = String(formData.get("user") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!user || !password) return { status: "error", message: "Bitte Benutzer und Passwort eingeben." };
  if (!user.includes("@")) user = `${user}@liwa.local`;

  const supabase = await createSessionClient();
  if (!supabase) return { status: "error", message: "Die Datenbank ist noch nicht verbunden." };

  const { data: auth, error } = await supabase.auth.signInWithPassword({ email: user, password });
  if (error || !auth.user) {
    return {
      status: "error",
      message: error?.status === 429 ? "Zu viele Versuche. Bitte kurz warten." : "Benutzer oder Passwort stimmt nicht.",
    };
  }
  const { data: staff } = await supabase.from("staff").select("user_id").eq("user_id", auth.user.id).maybeSingle();
  if (!staff) {
    await supabase.auth.signOut();
    return { status: "error", message: "Dieses Konto hat keinen Zugang zur Verwaltung." };
  }
  redirect("/admin");
}

export async function changePasswordAction(_p: FormResult, formData: FormData): Promise<FormResult> {
  const { supabase } = await requireStaff();
  const pw = String(formData.get("password") ?? "");
  const repeat = String(formData.get("repeat") ?? "");
  if (pw.length < 10) return fail("Mindestens 10 Zeichen.");
  if (pw !== repeat) return fail("Die Passwörter stimmen nicht überein.");
  const { error } = await supabase.auth.updateUser({ password: pw });
  if (error) return fail("Konnte nicht geändert werden.");
  return ok("Passwort geändert");
}

/* ───────────────────────── Bewertungen ───────────────────────── */

export async function setReviewStatusAction(_p: FormResult, formData: FormData): Promise<FormResult> {
  const { supabase } = await requireStaff();
  const id = z.uuid().safeParse(formData.get("id"));
  const status = z.enum(["approved", "rejected"]).safeParse(formData.get("status"));
  if (!id.success || !status.success) return fail("Ungültig.");
  const { error } = await supabase.from("reviews").update({ status: status.data }).eq("id", id.data);
  if (error) return fail("Konnte nicht gespeichert werden.");
  updateTag(CONTENT_TAG);
  revalidatePath("/admin/bewertungen");
  return ok(status.data === "approved" ? "Bewertung ist jetzt auf der Website" : "Bewertung ausgeblendet");
}

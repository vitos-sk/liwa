"use server";

import { after } from "next/server";
import {
  bookingSchema,
  reviewSchema,
  waitlistSchema,
  type ReviewState,
  type BookingInput,
  type BookingState,
  type WaitlistState,
} from "@/lib/booking-schema";
import { getSlots, insertBooking, isWithinWindow, joinWaitlist } from "@/lib/bookings";
import { getResolvedService } from "@/lib/content";
import { sendBookingEmails } from "@/lib/email";
import { createAdminClient, isBookingLive } from "@/lib/supabase/admin";
import { ADMIN_LIVE } from "@/lib/admin-mode";

/** Unter dieser Zeit (ms) zwischen Laden und Absenden handelt es sich fast sicher um einen Bot. */
const MIN_FILL_MS = 2000;

const looksLikeBot = (raw: Record<string, FormDataEntryValue>) => {
  const startedAt = Number(raw.startedAt);
  return Boolean(raw.website) || !startedAt || Date.now() - startedAt < MIN_FILL_MS;
};

export async function createBooking(_prev: BookingState, formData: FormData): Promise<BookingState> {
  const raw = Object.fromEntries(formData);
  // Honeypot / Zeitfalle: Bots bekommen eine scheinbare Bestätigung, es wird nichts gespeichert.
  const isBot = looksLikeBot(raw);

  const parsed = bookingSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<keyof BookingInput, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof BookingInput;
      fieldErrors[key] ??= issue.message;
    }
    return { status: "error", message: "Bitte prüfen Sie Ihre Angaben.", fieldErrors };
  }

  const input = parsed.data;
  const service = await getResolvedService(input.serviceId);
  if (!service?.bookable) {
    return { status: "error", message: "Diese Leistung ist online nicht buchbar." };
  }

  const result = {
    serviceId: service.id,
    token: null as string | null,
    date: input.date,
    time: input.time,
    serviceName: service.name,
    durationMin: service.durationMin,
    name: input.name,
    demo: !isBookingLive,
  };
  if (isBot) return { status: "success", booking: result };

  const now = new Date();
  if (!isWithinWindow(input.date, now)) {
    return { status: "error", message: "Dieses Datum ist leider nicht buchbar.", slotTaken: true };
  }

  try {
    const slots = await getSlots(input.date, service, now);
    if (!slots.includes(input.time)) {
      return {
        status: "error",
        message: "Diese Uhrzeit ist leider nicht mehr frei. Bitte wählen Sie eine andere.",
        slotTaken: true,
      };
    }

    const outcome = await insertBooking({ service, ...input });

    if (!outcome.ok) {
      if (outcome.reason === "slot_taken") {
        return {
          status: "error",
          message: "Diese Uhrzeit wurde gerade vergeben. Bitte wählen Sie eine andere.",
          slotTaken: true,
        };
      }
      if (outcome.reason === "too_many") {
        return { status: "error", message: "Sie haben bereits mehrere offene Termine. Bitte rufen Sie uns kurz an." };
      }
      throw new Error("insert failed");
    }

    // Mails nach der Antwort senden: Der Kunde wartet nicht auf den Mailserver.
    after(() => sendBookingEmails({ serviceName: service.name, ...input, token: outcome.token }));

    return { status: "success", booking: { ...result, token: outcome.token } };
  } catch (e) {
    console.error("[booking]", e);
    return {
      status: "error",
      message: "Das hat leider nicht geklappt. Bitte versuchen Sie es erneut oder rufen Sie uns an.",
    };
  }
}

/** "Benachrichtigen, wenn etwas frei wird" */
export async function joinWaitlistAction(_prev: WaitlistState, formData: FormData): Promise<WaitlistState> {
  const raw = Object.fromEntries(formData);
  if (looksLikeBot(raw)) return { status: "ok" };

  const parsed = waitlistSchema.safeParse(raw);
  if (!parsed.success) return { status: "error", message: "Bitte prüfen Sie die E-Mail-Adresse." };

  const service = await getResolvedService(parsed.data.serviceId);
  if (!service?.bookable || !isWithinWindow(parsed.data.date, new Date())) {
    return { status: "error", message: "Für diesen Tag ist keine Warteliste möglich." };
  }

  const r = await joinWaitlist(parsed.data);
  if (r === "too_many") return { status: "error", message: "Sie stehen bereits für mehrere Tage auf der Warteliste." };
  if (r === "error") return { status: "error", message: "Das hat nicht geklappt. Bitte versuchen Sie es erneut." };
  return { status: "ok" };
}

/** Bewertung über die Website: wird gespeichert und erscheint erst nach Freigabe in der Verwaltung. */
export async function submitReviewAction(_prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const raw = Object.fromEntries(formData);
  const parsed = reviewSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<"rating" | "name" | "email" | "text", string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof typeof fieldErrors;
      fieldErrors[key] ??= issue.message;
    }
    return { status: "error", message: "Bitte prüfen Sie Ihre Angaben.", fieldErrors };
  }
  const r = parsed.data;
  const db = ADMIN_LIVE ? createAdminClient() : null;
  if (looksLikeBot(raw) || !db) return { status: "ok", demo: !db, rating: r.rating };

  // Höchstens zwei Bewertungen pro E-Mail und Tag
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await db
    .from("reviews")
    .select("id", { count: "exact", head: true })
    .eq("email", r.email)
    .gt("created_at", since);
  if ((count ?? 0) >= 2) return { status: "error", message: "Sie haben heute schon eine Bewertung abgegeben. Danke!" };

  const { error } = await db.from("reviews").insert({ name: r.name, email: r.email, rating: r.rating, text: r.text });
  if (error) {
    console.error("[review] insert", error.message);
    return { status: "error", message: "Das hat nicht geklappt. Bitte versuchen Sie es später erneut." };
  }
  return { status: "ok", demo: false, rating: r.rating };
}

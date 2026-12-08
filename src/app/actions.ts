"use server";

import { after } from "next/server";
import { bookingSchema, type BookingInput, type BookingState } from "@/lib/booking-schema";
import { getSlots, insertBooking, isWithinWindow } from "@/lib/bookings";
import { sendBookingEmails } from "@/lib/email";
import { getService } from "@/lib/services";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/** Unter dieser Zeit (ms) zwischen Laden und Absenden handelt es sich fast sicher um einen Bot. */
const MIN_FILL_MS = 2000;

export async function createBooking(_prev: BookingState, formData: FormData): Promise<BookingState> {
  const raw = Object.fromEntries(formData);

  // Honeypot / Zeitfalle: Bots bekommen eine scheinbare Bestätigung, es wird nichts gespeichert.
  const startedAt = Number(raw.startedAt);
  const isBot = Boolean(raw.website) || !startedAt || Date.now() - startedAt < MIN_FILL_MS;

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
  const service = getService(input.serviceId);
  if (!service?.bookable) {
    return { status: "error", message: "Diese Leistung ist online nicht buchbar." };
  }

  const result = {
    date: input.date,
    time: input.time,
    serviceName: service.name,
    durationMin: service.durationMin,
    name: input.name,
    demo: !isSupabaseConfigured,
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

    const outcome = await insertBooking({
      service,
      date: input.date,
      time: input.time,
      name: input.name,
      phone: input.phone,
      email: input.email,
    });

    if (!outcome.ok) {
      if (outcome.reason === "slot_taken") {
        return {
          status: "error",
          message: "Diese Uhrzeit wurde gerade vergeben. Bitte wählen Sie eine andere.",
          slotTaken: true,
        };
      }
      if (outcome.reason === "too_many") {
        return {
          status: "error",
          message: "Sie haben bereits mehrere offene Termine. Bitte rufen Sie uns kurz an.",
        };
      }
      throw new Error("insert failed");
    }

    // Mails nach der Antwort senden: Der Kunde wartet nicht auf den Mailserver.
    after(() =>
      sendBookingEmails({
        serviceName: service.name,
        date: input.date,
        time: input.time,
        name: input.name,
        phone: input.phone,
        email: input.email,
        cancelToken: outcome.cancelToken,
      }),
    );

    return { status: "success", booking: result };
  } catch (e) {
    console.error("[booking]", e);
    return {
      status: "error",
      message: "Das hat leider nicht geklappt. Bitte versuchen Sie es erneut oder rufen Sie uns an.",
    };
  }
}

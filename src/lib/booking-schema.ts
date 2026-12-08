import { z } from "zod";
import { isValidDate } from "./time";

export const bookingSchema = z.object({
  serviceId: z.string().min(1, { error: "Bitte eine Leistung wählen." }),
  date: z.string().refine(isValidDate, { error: "Bitte ein Datum wählen." }),
  time: z.string().regex(/^\d{2}:\d{2}$/, { error: "Bitte eine Uhrzeit wählen." }),
  name: z.string().trim().min(2, { error: "Bitte Ihren Namen angeben." }).max(80, { error: "Der Name ist zu lang." }),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9 ()/-]{6,30}$/, { error: "Bitte eine gültige Telefonnummer angeben." })
    .refine((v) => v.replace(/\D/g, "").length >= 6, { error: "Bitte eine gültige Telefonnummer angeben." }),
  email: z
    .union([z.literal(""), z.email({ error: "Bitte eine gültige E-Mail angeben." }).max(120)])
    .optional()
    .transform((v) => (v ? v.toLowerCase() : null)),
});

export type BookingInput = z.output<typeof bookingSchema>;

export type BookingResult = {
  serviceId: string;
  /** Geheimer Link zum Verschieben/Stornieren (null im Demo-Modus) */
  token: string | null;
  date: string;
  time: string;
  serviceName: string;
  durationMin: number;
  name: string;
  demo: boolean;
};

export type BookingState =
  | { status: "idle" }
  | { status: "success"; booking: BookingResult }
  | {
      status: "error";
      message: string;
      fieldErrors?: Partial<Record<keyof BookingInput, string>>;
      /** Slot ist inzwischen weg → zurück zur Zeitauswahl */
      slotTaken?: boolean;
    };

export const waitlistSchema = z.object({
  serviceId: z.string().min(1).max(40),
  date: z.string().refine(isValidDate, { error: "Ungültiges Datum." }),
  name: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => (v && v.length >= 2 ? v : null)),
  email: z
    .email({ error: "Bitte eine gültige E-Mail angeben." })
    .max(120)
    .transform((v) => v.toLowerCase()),
});

export type WaitlistState = { status: "idle" } | { status: "ok" } | { status: "error"; message: string };

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, { error: "Bitte Sterne wählen." }).max(5),
  name: z.string().trim().min(2, { error: "Bitte Ihren Namen angeben." }).max(60),
  email: z
    .email({ error: "Bitte eine gültige E-Mail angeben." })
    .max(120)
    .transform((v) => v.toLowerCase()),
  text: z
    .string()
    .trim()
    .min(10, { error: "Ein, zwei Sätze reichen, mindestens 10 Zeichen." })
    .max(1000, { error: "Bitte höchstens 1000 Zeichen." }),
});

export type ReviewState =
  | { status: "idle" }
  | { status: "ok"; demo: boolean; rating: number }
  | { status: "error"; message: string; fieldErrors?: Partial<Record<"rating" | "name" | "email" | "text", string>> };

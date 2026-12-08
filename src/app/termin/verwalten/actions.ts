"use server";

import { after } from "next/server";
import { z } from "zod";
import { berlinDate, berlinTime, cancelByToken, isWithinWindow, rescheduleByToken } from "@/lib/bookings";
import { getResolvedService } from "@/lib/content";
import { sendCancelEmails, sendRescheduleEmails } from "@/lib/email";
import { notifyFreedDay } from "@/lib/notify";
import { isValidDate } from "@/lib/time";

export type ManageState =
  | { status: "idle" }
  | { status: "rescheduled"; date: string; time: string }
  | { status: "cancelled" }
  | { status: "error"; message: string; slotTaken?: boolean };

const DEMO = "demo";

const rescheduleSchema = z.object({
  token: z.string().min(4).max(40),
  serviceId: z.string().min(1).max(40),
  date: z.string().refine(isValidDate),
  time: z.string().regex(/^\d{2}:\d{2}$/),
});

export async function rescheduleAction(_prev: ManageState, formData: FormData): Promise<ManageState> {
  const parsed = rescheduleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: "Bitte wählen Sie Tag und Uhrzeit." };
  const { token, serviceId, date, time } = parsed.data;

  if (token === DEMO) return { status: "rescheduled", date, time };

  const service = await getResolvedService(serviceId);
  if (!service || !isWithinWindow(date, new Date())) {
    return { status: "error", message: "Dieser Tag ist leider nicht buchbar." };
  }

  const r = await rescheduleByToken(token, service, date, time);
  if (!r.ok) {
    if (r.reason === "slot_taken") {
      return {
        status: "error",
        message: "Diese Uhrzeit wurde gerade vergeben. Bitte wählen Sie eine andere.",
        slotTaken: true,
      };
    }
    if (r.reason === "not_found") {
      return {
        status: "error",
        message: "Dieser Termin kann online nicht mehr geändert werden. Bitte rufen Sie uns an.",
      };
    }
    return { status: "error", message: "Das hat nicht geklappt. Bitte versuchen Sie es erneut oder rufen Sie uns an." };
  }

  const prevDate = berlinDate(r.before.startsAt);
  after(async () => {
    await sendRescheduleEmails({
      serviceName: r.after.serviceName,
      date,
      time,
      name: r.after.name,
      phone: r.after.phone,
      email: r.after.email,
      token,
      previous: { date: prevDate, time: berlinTime(r.before.startsAt) },
    });
    await notifyFreedDay(prevDate);
  });
  return { status: "rescheduled", date, time };
}

export async function cancelAction(_prev: ManageState, formData: FormData): Promise<ManageState> {
  const token = String(formData.get("token") ?? "");
  if (token === DEMO) return { status: "cancelled" };

  const b = await cancelByToken(token);
  if (!b) return { status: "error", message: "Das hat nicht geklappt. Bitte rufen Sie uns kurz an." };

  const date = berlinDate(b.startsAt);
  after(async () => {
    await sendCancelEmails({
      serviceName: b.serviceName,
      date,
      time: berlinTime(b.startsAt),
      name: b.name,
      phone: b.phone,
      email: b.email,
    });
    await notifyFreedDay(date);
  });
  return { status: "cancelled" };
}

"use server";

import { cancelByToken } from "@/lib/bookings";

export async function cancelBooking(_prev: "ok" | "error" | null, formData: FormData): Promise<"ok" | "error"> {
  const token = String(formData.get("token") ?? "");
  return (await cancelByToken(token)) ? "ok" : "error";
}

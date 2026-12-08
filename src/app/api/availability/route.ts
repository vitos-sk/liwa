import type { NextRequest } from "next/server";
import { getSlots } from "@/lib/bookings";
import { getService } from "@/lib/services";
import { isValidDate } from "@/lib/time";

/** Freie Uhrzeiten für Leistung + Tag. Gibt nur Zeiten zurück, keine Kundendaten. */
export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get("date") ?? "";
  const service = getService(request.nextUrl.searchParams.get("service") ?? "");

  if (!isValidDate(date) || !service?.bookable) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  try {
    const slots = await getSlots(date, service);
    return Response.json({ date, slots }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[availability]", e);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}

import type { NextRequest } from "next/server";
import { findByToken, getNextFree, getSlots } from "@/lib/bookings";
import { getResolvedService } from "@/lib/content";
import { isValidDate } from "@/lib/time";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Freie Uhrzeiten für Leistung + Tag. Gibt nur Zeiten zurück, keine Kundendaten.
 * Ohne Parameter: nächster freier Termin ("Heute noch frei: 15:30").
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  if (!params.has("date") && !params.has("service")) {
    try {
      return Response.json({ next: await getNextFree() }, { headers: NO_STORE });
    } catch (e) {
      console.error("[availability] next", e);
      return Response.json({ next: null }, { status: 503, headers: NO_STORE });
    }
  }

  const date = params.get("date") ?? "";
  const service = await getResolvedService(params.get("service") ?? "");
  if (!isValidDate(date) || !service?.bookable) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  try {
    // Beim Umbuchen (?t=…) zählt der eigene Termin nicht als belegt.
    const token = params.get("t");
    const own = token ? await findByToken(token) : null;
    const slots = await getSlots(date, service, new Date(), own?.id);
    return Response.json({ date, slots }, { headers: NO_STORE });
  } catch (e) {
    console.error("[availability]", e);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}

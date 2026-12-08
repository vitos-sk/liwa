import type { NextRequest } from "next/server";
import { berlinDate, berlinTime, claimReminders, unclaimReminder } from "@/lib/bookings";
import { sendReminder } from "@/lib/email";

/**
 * Erinnerung am Vortag. Läuft täglich per Vercel Cron (vercel.json, 16:00 UTC = 17/18 Uhr in Freiburg).
 * Vercel schickt "Authorization: Bearer $CRON_SECRET"; ohne passendes Secret passiert nichts.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const rows = await claimReminders();
  let sent = 0;
  for (const r of rows) {
    const ok = await sendReminder({
      serviceName: r.booking.serviceName,
      date: berlinDate(r.booking.startsAt),
      time: berlinTime(r.booking.startsAt),
      name: r.booking.name,
      phone: r.booking.phone,
      email: r.booking.email,
      token: r.token,
    });
    if (ok) sent++;
    else await unclaimReminder(r.id); // beim nächsten Lauf erneut versuchen
  }
  return Response.json({ due: rows.length, sent }, { headers: { "Cache-Control": "no-store" } });
}

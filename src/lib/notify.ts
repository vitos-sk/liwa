import "server-only";
import { claimWaitlistHits } from "./bookings";
import { getResolvedService } from "./content";
import { sendWaitlistNotice } from "./email";

/** Ein Platz an diesem Tag ist frei geworden: Warteliste benachrichtigen. */
export async function notifyFreedDay(date: string) {
  try {
    const hits = await claimWaitlistHits(date, getResolvedService);
    for (const h of hits) {
      const service = await getResolvedService(h.serviceId);
      await sendWaitlistNotice({ ...h, serviceName: service?.name ?? "Ihr Wunschtermin" });
    }
  } catch (e) {
    console.error("[waitlist] notify failed", e);
  }
}

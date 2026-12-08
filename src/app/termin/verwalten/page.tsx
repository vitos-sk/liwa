import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { SimplePage } from "@/components/legal-page";
import { PhoneLink } from "@/components/phone-link";
import { berlinDate, berlinTime, findByToken } from "@/lib/bookings";
import { getResolvedService } from "@/lib/content";
import { isValidDate } from "@/lib/time";
import { ManageBooking, type ManagedView } from "./manage-booking";

export const metadata: Metadata = { title: "Termin verwalten", robots: { index: false, follow: false } };

export default function ManagePage({ searchParams }: PageProps<"/termin/verwalten">) {
  return (
    <SimplePage title="Ihr Termin">
      <Suspense fallback={<div className="bg-paper h-40 animate-pulse rounded-[var(--radius-card)]" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </SimplePage>
  );
}

const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

async function Content({ searchParams }: Pick<PageProps<"/termin/verwalten">, "searchParams">) {
  const q = await searchParams;
  const token = str(q.t);
  const view = token === "demo" ? await demoView(str(q.s), str(q.d), str(q.h)) : await realView(token);

  if (!view) {
    return (
      <p>
        Diesen Termin konnten wir nicht finden. Vielleicht ist der Link unvollständig. Rufen Sie uns gern an:{" "}
        <PhoneLink />
      </p>
    );
  }

  if (view.status === "cancelled") {
    return (
      <>
        <p>Dieser Termin ist storniert.</p>
        <p>
          <Link href="/#termin">Neuen Termin buchen</Link>
        </p>
      </>
    );
  }

  if (view.past) {
    return (
      <>
        <p>Dieser Termin liegt in der Vergangenheit. Danke für Ihren Besuch!</p>
        <p>
          <Link href="/#termin">Neuen Termin buchen</Link>
        </p>
      </>
    );
  }

  return <ManageBooking view={view} />;
}

async function realView(token: string): Promise<ManagedView | null> {
  const b = token ? await findByToken(token) : null;
  if (!b) return null;
  const service = await getResolvedService(b.serviceId);
  return {
    token,
    serviceId: b.serviceId,
    serviceName: b.serviceName,
    durationMin: Math.round((b.endsAt.getTime() - b.startsAt.getTime()) / 60_000),
    date: berlinDate(b.startsAt),
    time: berlinTime(b.startsAt),
    name: b.name,
    status: b.status === "cancelled" ? "cancelled" : "active",
    past: b.startsAt <= new Date(),
    reschedulable: Boolean(service),
    demo: false,
  };
}

/** Demo-Modus: Termin aus der URL (nach einer Demo-Buchung). */
async function demoView(serviceId: string, date: string, time: string): Promise<ManagedView | null> {
  const service = await getResolvedService(serviceId);
  if (!service || !isValidDate(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  return {
    token: "demo",
    serviceId,
    serviceName: service.name,
    durationMin: service.durationMin,
    date,
    time,
    name: "",
    status: "active",
    past: false,
    reschedulable: true,
    demo: true,
  };
}

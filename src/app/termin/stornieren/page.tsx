import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { SimplePage } from "@/components/legal-page";
import { findByCancelToken } from "@/lib/bookings";
import { SALON } from "@/lib/site";
import { formatLongDate, fromMinutes, toBerlin } from "@/lib/time";
import { CancelButton } from "./cancel-button";

export const metadata: Metadata = { title: "Termin stornieren", robots: { index: false } };

export default function CancelPage({ searchParams }: PageProps<"/termin/stornieren">) {
  return (
    <SimplePage title="Termin stornieren">
      <Suspense fallback={<p className="text-muted">Termin wird geladen …</p>}>
        <CancelContent searchParams={searchParams} />
      </Suspense>
    </SimplePage>
  );
}

async function CancelContent({ searchParams }: Pick<PageProps<"/termin/stornieren">, "searchParams">) {
  const { t } = await searchParams;
  const token = typeof t === "string" ? t : "";
  const booking = token ? await findByCancelToken(token) : null;

  if (!booking) {
    return (
      <p>
        Diesen Termin konnten wir nicht finden. Bitte rufen Sie uns an: <a href={SALON.phoneHref}>{SALON.phone}</a>
      </p>
    );
  }

  const z = toBerlin(booking.startsAt);
  const when = `${formatLongDate(z.date)}, ${fromMinutes(z.minutes)} Uhr`;

  if (booking.status === "cancelled") {
    return (
      <>
        <p>Dieser Termin ist bereits storniert.</p>
        <p>
          <Link href="/#termin">Neuen Termin buchen</Link>
        </p>
      </>
    );
  }

  return (
    <>
      <div className="bg-paper rounded-[var(--radius-card)] p-6">
        <p className="text-ink font-medium">{booking.serviceName}</p>
        <p className="text-muted">{when}</p>
      </div>
      <CancelButton token={token} />
    </>
  );
}

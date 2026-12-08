import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getStaff } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { NotConnected } from "../not-connected";

export type Staff = NonNullable<Awaited<ReturnType<typeof getStaff>>>;

/** Nur für eingeloggte Mitarbeiter. Liest Cookies, daher in Suspense (Rest der Seite bleibt statisch). */
export function AdminGate({ children }: { children: (staff: Staff) => Promise<React.ReactNode> | React.ReactNode }) {
  if (!isSupabaseConfigured) return <NotConnected />;
  return (
    <Suspense fallback={<Skeleton />}>
      <Inner>{children}</Inner>
    </Suspense>
  );
}

async function Inner({ children }: { children: (staff: Staff) => Promise<React.ReactNode> | React.ReactNode }) {
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  return <>{await children(staff)}</>;
}

function Skeleton() {
  return (
    <div className="flex flex-col gap-4 pt-4" aria-busy="true" aria-label="Lädt">
      <div className="bg-paper h-12 w-56 animate-pulse rounded-xl" />
      <div className="bg-paper h-40 animate-pulse rounded-2xl" />
      <div className="bg-paper h-40 animate-pulse rounded-2xl" />
    </div>
  );
}

export function PageTitle({
  title,
  sub,
  aside,
}: {
  title: React.ReactNode;
  sub?: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[clamp(2.25rem,1.6rem+2.5vw,3.5rem)] leading-none">{title}</h1>
        {sub && <p className="text-muted mt-3 max-w-[36rem] text-[0.9375rem]">{sub}</p>}
      </div>
      {aside}
    </div>
  );
}

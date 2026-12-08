"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "@/components/toast";
import { DEMO_REVIEWS_KEY, type DemoReview } from "@/components/sections/reviews-view";
import { demoSignedIn } from "./store";

const dateFmt = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", year: "numeric" });

/** Demo: Bewertungen aus dem Website-Formular (im Browser) freigeben oder ablehnen. */
export function DemoReviews() {
  const router = useRouter();
  const [rows, setRows] = useState<DemoReview[] | null>(null);

  useEffect(() => {
    if (!demoSignedIn()) return router.replace("/admin/login");
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Daten liegen im Browser
      setRows(JSON.parse(localStorage.getItem(DEMO_REVIEWS_KEY) ?? "[]"));
    } catch {
      setRows([]);
    }
  }, [router]);

  const save = (next: DemoReview[]) => {
    setRows(next);
    try {
      localStorage.setItem(DEMO_REVIEWS_KEY, JSON.stringify(next));
    } catch {}
  };

  if (!rows) return <div className="bg-paper h-40 animate-pulse rounded-lg" aria-busy="true" />;
  const visible = rows.filter((r) => r.status !== "rejected");
  const pending = visible.filter((r) => r.status === "pending").length;

  return (
    <div>
      <div className="bg-blush text-ink mb-8 rounded-md px-4 py-3 text-[0.875rem]">
        <strong className="font-medium">Demo.</strong> Schreiben Sie auf der Website unter „Stimmen“ eine Bewertung, sie
        erscheint hier. Nach „Freigeben“ ist sie auf der Website sichtbar (in diesem Browser).
      </div>
      <h1 className="text-[clamp(2.25rem,1.6rem+2.5vw,3.5rem)] leading-none">Bewertungen</h1>
      <p className="text-muted mt-3 max-w-[36rem] text-[0.9375rem]">
        Bewertungen über die Website erscheinen erst nach Ihrer Freigabe. Google-Bewertungen kommen automatisch dazu.
      </p>
      <p className="text-muted mt-8 text-[0.875rem]">
        {pending} warten auf Freigabe · {visible.length - pending} veröffentlicht
      </p>
      {visible.length === 0 ? (
        <div className="bg-paper mt-4 rounded-lg p-6">
          <p className="text-muted">Noch keine Bewertungen.</p>
          <Link href="/#bewertungen" className="link-arrow mt-2">
            Zur Website, Bewertung schreiben →
          </Link>
        </div>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {visible.map((r) => (
            <li key={r.id} className="bg-paper rounded-lg p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-medium">
                  <span className="text-gold mr-2 tracking-[0.1em]" aria-label={`${r.rating} von 5 Sternen`}>
                    {"★".repeat(r.rating)}
                    <span className="text-line">{"★".repeat(5 - r.rating)}</span>
                  </span>
                  {r.author}
                </p>
                <span
                  className={`rounded-md px-2.5 py-1 text-[0.75rem] ${r.status === "approved" ? "bg-emerald-50 text-emerald-800" : "bg-blush text-rose"}`}
                >
                  {r.status === "approved" ? "veröffentlicht" : "wartet"}
                </span>
              </div>
              <p className="text-ink/85 mt-3 leading-relaxed">„{r.text}“</p>
              <p className="text-muted mt-3 text-[0.8125rem]">
                {r.when ? dateFmt.format(new Date(r.when)) : ""} · {r.email}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {r.status !== "approved" && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      save(rows.map((x) => (x.id === r.id ? { ...x, status: "approved" } : x)));
                      toast({
                        title: "Bewertung ist jetzt auf der Website",
                        action: { label: "Ansehen", href: "/#bewertungen" },
                      });
                    }}
                  >
                    Freigeben
                  </button>
                )}
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    save(rows.map((x) => (x.id === r.id ? { ...x, status: "rejected" } : x)));
                    toast({ title: r.status === "approved" ? "Ausgeblendet" : "Abgelehnt" });
                  }}
                >
                  {r.status === "approved" ? "Ausblenden" : "Ablehnen"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

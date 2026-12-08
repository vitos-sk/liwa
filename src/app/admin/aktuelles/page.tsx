import type { Metadata } from "next";
import { ADMIN_LIVE } from "@/lib/admin-mode";
import { DemoPosts } from "../_demo/demo-admin";
import Link from "next/link";
import { formatPostDate } from "@/lib/photos";
import { AdminGate, PageTitle } from "../_components/gate";

export const metadata: Metadata = { title: "Aktuelles" };

type Row = {
  id: string;
  title: string;
  slug: string;
  published: boolean;
  published_at: string | null;
  updated_at: string;
};

export default function PostsPage() {
  if (!ADMIN_LIVE) return <DemoPosts />;
  return (
    <AdminGate>
      {async (staff) => {
        const { data } = await staff.supabase
          .from("posts")
          .select("id, title, slug, published, published_at, updated_at")
          .order("updated_at", { ascending: false });
        const rows = (data ?? []) as Row[];
        return (
          <div>
            <PageTitle
              title="Aktuelles"
              sub="Neuigkeiten, Angebote, Urlaubszeiten. Veröffentlichte Beiträge erscheinen auf der Startseite (die neuesten drei) und unter /aktuelles."
              aside={
                <Link href="/admin/aktuelles/neu" className="btn btn-primary btn-sm">
                  + Neuer Beitrag
                </Link>
              }
            />
            {rows.length === 0 ? (
              <div className="bg-paper mt-10 rounded-lg p-8 text-center">
                <p className="font-serif text-[1.5rem]">Noch keine Beiträge</p>
                <p className="text-muted mt-2">
                  Zum Beispiel: „Neu bei uns: Balayage-Spezialistin“ oder „Weihnachtsöffnungszeiten“.
                </p>
                <Link href="/admin/aktuelles/neu" className="btn btn-primary btn-sm mt-6">
                  Ersten Beitrag schreiben
                </Link>
              </div>
            ) : (
              <ul className="bg-paper mt-10 overflow-hidden rounded-lg">
                {rows.map((p) => (
                  <li key={p.id} className="border-line border-b last:border-0">
                    <Link
                      href={`/admin/aktuelles/${p.id}`}
                      className="hover:bg-cream/60 flex items-center gap-4 px-5 py-4 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{p.title}</p>
                        <p className="text-muted truncate text-[0.8125rem]">
                          /aktuelles/{p.slug} ·{" "}
                          {p.published
                            ? `veröffentlicht ${formatPostDate(p.published_at)}`
                            : `Entwurf, bearbeitet ${formatPostDate(p.updated_at)}`}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-md px-2.5 py-1 text-[0.75rem] ${p.published ? "bg-emerald-50 text-emerald-800" : "bg-cream text-muted"}`}
                      >
                        {p.published ? "online" : "Entwurf"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      }}
    </AdminGate>
  );
}

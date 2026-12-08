import type { Metadata } from "next";
import { ADMIN_LIVE } from "@/lib/admin-mode";
import { setReviewStatusAction } from "../actions";
import { AdminGate, PageTitle } from "../_components/gate";
import { AdminForm, Submit } from "../_components/form";
import { DemoReviews } from "../_demo/demo-reviews";

export const metadata: Metadata = { title: "Bewertungen" };

type Row = {
  id: string;
  name: string;
  email: string;
  rating: number;
  text: string;
  status: string;
  created_at: string;
};

const dateFmt = new Intl.DateTimeFormat("de-DE", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Berlin",
});

export default function ReviewsAdminPage() {
  if (!ADMIN_LIVE) return <DemoReviews />;
  return (
    <AdminGate>
      {async (staff) => {
        const { data } = await staff.supabase
          .from("reviews")
          .select("id, name, email, rating, text, status, created_at")
          .neq("status", "rejected")
          .order("created_at", { ascending: false })
          .limit(100);
        const rows = (data ?? []) as Row[];
        const pending = rows.filter((r) => r.status === "pending");
        return (
          <div>
            <PageTitle
              title="Bewertungen"
              sub="Bewertungen über die Website erscheinen erst nach Ihrer Freigabe. Google-Bewertungen kommen automatisch dazu."
            />
            <p className="text-muted mt-8 text-[0.875rem]">
              {pending.length} warten auf Freigabe · {rows.length - pending.length} veröffentlicht
            </p>
            {rows.length === 0 ? (
              <p className="bg-paper text-muted mt-4 rounded-lg p-6">Noch keine Bewertungen über die Website.</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-3">
                {rows.map((r) => (
                  <li key={r.id} className="bg-paper rounded-lg p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="font-medium">
                        <span className="text-gold mr-2 tracking-[0.1em]" aria-label={`${r.rating} von 5 Sternen`}>
                          {"★".repeat(r.rating)}
                          <span className="text-line">{"★".repeat(5 - r.rating)}</span>
                        </span>
                        {r.name}
                      </p>
                      <span
                        className={`rounded-md px-2.5 py-1 text-[0.75rem] ${r.status === "approved" ? "bg-emerald-50 text-emerald-800" : "bg-blush text-rose"}`}
                      >
                        {r.status === "approved" ? "veröffentlicht" : "wartet"}
                      </span>
                    </div>
                    <p className="text-ink/85 mt-3 leading-relaxed">„{r.text}“</p>
                    <p className="text-muted mt-3 text-[0.8125rem]">
                      {dateFmt.format(new Date(r.created_at))} ·{" "}
                      <a href={`mailto:${r.email}`} className="hover:text-ink underline">
                        {r.email}
                      </a>
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {r.status !== "approved" && (
                        <AdminForm action={setReviewStatusAction}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="status" value="approved" />
                          <Submit>Freigeben</Submit>
                        </AdminForm>
                      )}
                      <AdminForm
                        action={setReviewStatusAction}
                        confirm={r.status === "approved" ? "Bewertung von der Website nehmen?" : undefined}
                      >
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="status" value="rejected" />
                        <Submit className="btn btn-ghost btn-sm">
                          {r.status === "approved" ? "Ausblenden" : "Ablehnen"}
                        </Submit>
                      </AdminForm>
                    </div>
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

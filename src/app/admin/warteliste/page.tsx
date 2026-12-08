import type { Metadata } from "next";
import { ADMIN_LIVE } from "@/lib/admin-mode";
import { DemoWaitlist } from "../_demo/demo-admin";
import { getService } from "@/lib/services";
import { formatLongDate, toBerlin } from "@/lib/time";
import { deleteWaitlistAction } from "../actions";
import { AdminGate, PageTitle } from "../_components/gate";
import { AdminForm, Submit } from "../_components/form";

export const metadata: Metadata = { title: "Warteliste" };

type Row = {
  id: string;
  service_id: string;
  date: string;
  name: string | null;
  email: string;
  notified_at: string | null;
  created_at: string;
};

export default function WaitlistPage() {
  if (!ADMIN_LIVE) return <DemoWaitlist />;
  return (
    <AdminGate>
      {async (staff) => {
        const today = toBerlin(new Date()).date;
        const { data } = await staff.supabase
          .from("waitlist")
          .select("id, service_id, date, name, email, notified_at, created_at")
          .gte("date", today)
          .order("date")
          .order("created_at");
        const rows = (data ?? []) as Row[];
        const open = rows.filter((r) => !r.notified_at).length;

        return (
          <div>
            <PageTitle
              title="Warteliste"
              sub="Wer hier steht, bekommt automatisch eine E-Mail, sobald an seinem Wunschtag durch eine Absage etwas frei wird."
            />
            <p className="text-muted mt-8 text-[0.875rem]">
              {open} wartend · {rows.length - open} benachrichtigt
            </p>
            {rows.length === 0 ? (
              <p className="bg-paper text-muted mt-4 rounded-lg p-6">Niemand auf der Warteliste.</p>
            ) : (
              <ul className="bg-paper mt-4 overflow-hidden rounded-lg">
                {rows.map((r) => (
                  <li key={r.id} className="border-line flex items-center gap-4 border-b px-5 py-4 last:border-0">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        {formatLongDate(r.date)} · {getService(r.service_id)?.name ?? r.service_id}
                      </p>
                      <p className="text-muted truncate text-[0.875rem]">
                        {r.name ? `${r.name} · ` : ""}
                        <a href={`mailto:${r.email}`} className="text-ink hover:underline">
                          {r.email}
                        </a>
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2.5 py-1 text-[0.75rem] ${r.notified_at ? "bg-emerald-50 text-emerald-800" : "bg-cream text-muted"}`}
                    >
                      {r.notified_at ? "benachrichtigt" : "wartet"}
                    </span>
                    <AdminForm action={deleteWaitlistAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <Submit className="text-muted hover:bg-cream hover:text-ink rounded-md px-3 py-2 text-[0.8125rem]">
                        Entfernen
                      </Submit>
                    </AdminForm>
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

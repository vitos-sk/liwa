import type { Metadata } from "next";
import { ADMIN_LIVE } from "@/lib/admin-mode";
import { DemoSettings } from "../_demo/demo-admin";
import { changePasswordAction, saveSettingsAction } from "../actions";
import { AdminGate, PageTitle } from "../_components/gate";
import { AdminForm, Submit } from "../_components/form";
import { inputCls, labelCls } from "../_components/styles";

export const metadata: Metadata = { title: "Einstellungen" };

export default function SettingsPage() {
  if (!ADMIN_LIVE) return <DemoSettings />;
  return (
    <AdminGate>
      {async (staff) => {
        const { data } = await staff.supabase
          .from("site_settings")
          .select("announcement, announcement_active")
          .eq("id", 1)
          .maybeSingle();
        return (
          <div className="flex flex-col gap-14">
            <PageTitle title="Einstellungen" />

            <section>
              <h2 className="font-serif text-[1.75rem]">Hinweis oben auf der Website</h2>
              <p className="text-muted mt-1 text-[0.875rem]">
                Für Urlaub, geänderte Öffnungszeiten oder ein Angebot. Eine Zeile, max. 200 Zeichen.
              </p>
              <AdminForm action={saveSettingsAction} className="bg-paper mt-5 flex flex-col gap-4 rounded-lg p-5">
                <label className={labelCls}>
                  Text
                  <input
                    name="announcement"
                    maxLength={200}
                    defaultValue={data?.announcement ?? ""}
                    placeholder="z. B. Vom 24. bis 27. Dezember geschlossen. Frohe Feiertage!"
                    className={inputCls}
                  />
                </label>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex cursor-pointer items-center gap-2.5 text-[0.9375rem] select-none">
                    <input
                      type="checkbox"
                      name="active"
                      defaultChecked={data?.announcement_active ?? false}
                      className="size-5 accent-[var(--color-gold-deep)]"
                    />
                    Anzeigen
                  </label>
                  <span className="flex-1" />
                  <Submit pendingLabel="Speichert …">Speichern</Submit>
                </div>
              </AdminForm>
            </section>

            <section>
              <h2 className="font-serif text-[1.75rem]">Passwort ändern</h2>
              <p className="text-muted mt-1 text-[0.875rem]">Angemeldet als {staff.email}</p>
              <AdminForm
                action={changePasswordAction}
                resetOnSuccess
                className="bg-paper mt-5 grid gap-3 rounded-lg p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
              >
                <label className={labelCls}>
                  Neues Passwort
                  <input
                    name="password"
                    type="password"
                    minLength={10}
                    required
                    autoComplete="new-password"
                    className={inputCls}
                  />
                </label>
                <label className={labelCls}>
                  Wiederholen
                  <input
                    name="repeat"
                    type="password"
                    minLength={10}
                    required
                    autoComplete="new-password"
                    className={inputCls}
                  />
                </label>
                <Submit pendingLabel="…">Ändern</Submit>
              </AdminForm>
            </section>
          </div>
        );
      }}
    </AdminGate>
  );
}

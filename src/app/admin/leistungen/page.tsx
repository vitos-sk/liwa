import type { Metadata } from "next";
import { ADMIN_LIVE } from "@/lib/admin-mode";
import { DemoServices } from "../_demo/demo-admin";
import { SERVICE_GROUPS, type ServiceOverride } from "@/lib/services";
import { resetServiceAction, saveServiceAction } from "../actions";
import { AdminGate, PageTitle } from "../_components/gate";
import { AdminForm, Submit } from "../_components/form";
import { inputCls } from "../_components/styles";

export const metadata: Metadata = { title: "Leistungen" };

export default function ServicesPage() {
  if (!ADMIN_LIVE) return <DemoServices />;
  return (
    <AdminGate>
      {async (staff) => {
        const { data } = await staff.supabase
          .from("service_overrides")
          .select("service_id, price_from, duration_min, bookable, hidden");
        const byId = new Map(((data ?? []) as ServiceOverride[]).map((o) => [o.service_id, o]));

        return (
          <div>
            <PageTitle
              title="Leistungen & Preise"
              sub="Änderungen sind sofort auf der Website und im Online-Termin sichtbar. Leeres Feld = Standardwert."
            />
            <div className="mt-10 flex flex-col gap-10">
              {SERVICE_GROUPS.map((g) => (
                <section key={g.title}>
                  <h2 className="eyebrow">{g.title}</h2>
                  <ul className="mt-3 flex flex-col gap-2">
                    {g.services.map((s) => {
                      const o = byId.get(s.id);
                      const bookable = o?.bookable ?? s.bookable;
                      return (
                        <li key={s.id} className={`bg-paper rounded-lg p-4 sm:p-5 ${o?.hidden ? "opacity-60" : ""}`}>
                          <AdminForm
                            action={saveServiceAction}
                            className="grid grid-cols-2 items-end gap-3 sm:grid-cols-[1.4fr_1fr_1fr_auto]"
                          >
                            <input type="hidden" name="serviceId" value={s.id} />
                            <div className="col-span-2 sm:col-span-1">
                              <p className="font-medium">
                                {s.name}
                                {o && (
                                  <span className="bg-gold/15 text-gold-deep ml-2 rounded-md px-2 py-0.5 text-[0.6875rem]">
                                    angepasst
                                  </span>
                                )}
                              </p>
                              {s.detail && <p className="text-muted text-[0.8125rem]">{s.detail}</p>}
                            </div>
                            <label className="text-muted text-[0.8125rem]">
                              Preis ab (€)
                              <input
                                name="price"
                                type="number"
                                inputMode="numeric"
                                min={0}
                                max={10000}
                                defaultValue={o?.price_from ?? s.priceFrom ?? ""}
                                placeholder="auf Anfrage"
                                className={inputCls}
                              />
                            </label>
                            <label className="text-muted text-[0.8125rem]">
                              Dauer (Min.)
                              <input
                                name="duration"
                                type="number"
                                inputMode="numeric"
                                min={10}
                                max={600}
                                step={5}
                                defaultValue={o?.duration_min ?? s.durationMin}
                                className={inputCls}
                              />
                            </label>
                            <div className="col-span-2 flex flex-wrap items-center gap-x-5 gap-y-2 sm:col-span-4">
                              <Toggle name="bookable" label="Online buchbar" defaultChecked={bookable} />
                              <Toggle name="hidden" label="Ausblenden" defaultChecked={o?.hidden ?? false} />
                              <span className="flex-1" />
                              <Submit pendingLabel="Speichert …">Speichern</Submit>
                            </div>
                          </AdminForm>
                          {o && (
                            <AdminForm action={resetServiceAction} className="mt-2 text-right">
                              <input type="hidden" name="serviceId" value={s.id} />
                              <Submit className="text-muted hover:text-ink text-[0.8125rem] underline underline-offset-4">
                                Auf Standard zurücksetzen
                              </Submit>
                            </AdminForm>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        );
      }}
    </AdminGate>
  );
}

function Toggle({ name, label, defaultChecked }: { name: string; label: string; defaultChecked: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 py-1 text-[0.9375rem] select-none">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span
        aria-hidden
        className="bg-sand peer-checked:bg-gold peer-focus-visible:outline-gold-deep relative h-6 w-10 rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-4"
      />
      {label}
    </label>
  );
}

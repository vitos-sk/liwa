import { Reveal } from "@/components/motion";
import { SectionHead } from "@/components/section-head";
import type { ServiceGroup } from "@/lib/services";
import { PriceRow } from "./price-row";

/** Leistungen und Preise in einem: eine Liste statt zwei Abschnitte. */
export function Prices({ groups }: { groups: ServiceGroup[] }) {
  return (
    <section id="leistungen" className="scroll-mt-20 py-24 sm:py-32">
      <div className="container-page grid gap-16 lg:grid-cols-[1fr_1.25fr] lg:gap-24">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionHead index="02" label="Leistungen">
            Preise, <em>ehrlich.</em>
          </SectionHead>
          <Reveal delay={0.1}>
            <p className="text-muted mt-6 max-w-[22rem]">
              Der Preis richtet sich nach Länge und Aufwand. Wir nennen ihn immer, bevor wir anfangen.
            </p>
            <a href="#termin" className="btn btn-gold mt-8 hidden lg:inline-flex">
              Termin buchen
            </a>
          </Reveal>
        </div>

        <div className="flex flex-col gap-14">
          {groups.map((group) => (
            <Reveal key={group.title}>
              <h3 className="eyebrow">{group.title}</h3>
              <ul className="mt-3">
                {group.services.map((s) => (
                  <li key={s.id}>
                    <PriceRow service={s} />
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
          <p className="text-muted text-[0.8125rem]">Beispielpreise · Die endgültigen Preise legt der Salon fest.</p>
        </div>
      </div>
    </section>
  );
}

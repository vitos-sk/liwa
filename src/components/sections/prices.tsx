import { Reveal } from "@/components/motion";
import { SectionHead } from "@/components/section-head";
import { SERVICE_GROUPS, formatPrice } from "@/lib/services";

/** Leistungen und Preise in einem: eine Liste statt zwei Abschnitte. */
export function Prices() {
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
          {SERVICE_GROUPS.map((group) => (
            <Reveal key={group.title}>
              <h3 className="eyebrow">{group.title}</h3>
              <dl className="mt-3">
                {group.services.map((s) => (
                  <div key={s.id} className="group relative flex items-baseline justify-between gap-6 py-4">
                    <dt className="ease-soft font-serif text-[1.75rem] leading-tight transition-transform duration-500 group-hover:translate-x-2">
                      {s.name}
                    </dt>
                    <dd className="text-muted group-hover:text-ink shrink-0 tabular-nums transition-colors duration-300">
                      {formatPrice(s)}
                    </dd>
                    {/* Linie, die sich beim Hover in Gold füllt */}
                    <span aria-hidden className="bg-line absolute inset-x-0 bottom-0 h-px" />
                    <span
                      aria-hidden
                      className="bg-gold ease-soft absolute bottom-0 left-0 h-px w-full origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100"
                    />
                  </div>
                ))}
              </dl>
            </Reveal>
          ))}
          <p className="text-muted text-[0.8125rem]">Beispielpreise · Die endgültigen Preise legt der Salon fest.</p>
        </div>
      </div>
    </section>
  );
}

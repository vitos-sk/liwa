import { Reveal } from "@/components/motion";
import { SectionHead } from "@/components/section-head";
import { OpenStatus } from "@/components/open-status";
import { SALON } from "@/lib/site";
import { PhoneLink } from "@/components/phone-link";

export function Visit({ index = "04" }: { index?: string }) {
  return (
    <section id="anfahrt" className="scroll-mt-20 py-24 sm:py-32">
      <div className="container-page">
        <SectionHead index={index} label="Besuch">
          Mitten in <em>Zähringen</em>
        </SectionHead>

        <Reveal delay={0.1} className="border-line mt-12 grid gap-10 border-t pt-10 sm:grid-cols-3">
          <div>
            <p className="eyebrow">Adresse</p>
            <address className="text-lead mt-3 not-italic">
              {SALON.street}
              <br />
              {SALON.zip} {SALON.district}
            </address>
            {/* TODO [уточнить]: nächste Straßenbahn-Haltestelle */}
            <a href={SALON.mapsUrl} target="_blank" rel="noopener" className="link-arrow mt-4">
              Route planen →
            </a>
          </div>
          <div>
            <p className="eyebrow">Öffnungszeiten</p>
            <dl className="text-lead mt-3 grid grid-cols-[auto_1fr] gap-x-6 tabular-nums">
              <dt className="text-muted">Mo – Sa</dt>
              <dd>09 – 18 Uhr</dd>
              <dt className="text-muted">So</dt>
              <dd>geschlossen</dd>
            </dl>
            <div className="mt-3">
              <OpenStatus plain />
            </div>
          </div>
          <div>
            <p className="eyebrow">Kontakt</p>
            <PhoneLink className="text-lead hover:text-gold-deep mt-3 block w-fit" />
            <p className="text-muted mt-1 text-[0.8125rem]">Tippen zum Kopieren</p>
            <a
              href={SALON.instagram}
              target="_blank"
              rel="noopener"
              className="text-lead hover:text-gold-deep mt-3 block w-fit"
            >
              {SALON.instagramHandle}
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

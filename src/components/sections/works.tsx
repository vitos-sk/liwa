import { Reveal } from "@/components/motion";
import { SectionHead } from "@/components/section-head";
import { SALON } from "@/lib/site";
import { BeforeAfter } from "./before-after";

export function Works() {
  return (
    <section id="arbeiten" className="scroll-mt-20 py-24 sm:py-32">
      <div className="container-page">
        <SectionHead
          index="01"
          label="Arbeiten"
          className="mb-12 sm:mb-16"
          aside={
            <a href={SALON.instagram} target="_blank" rel="noopener" className="link-arrow shrink-0">
              {SALON.instagramHandle} →
            </a>
          }
        >
          Vorher <em>/ Nachher</em>
        </SectionHead>
        <Reveal>
          <BeforeAfter />
        </Reveal>
      </div>
    </section>
  );
}

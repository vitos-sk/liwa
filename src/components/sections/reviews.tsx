import { Reveal } from "@/components/motion";
import { SectionHead } from "@/components/section-head";
import { HIGHLIGHTS, REVIEWS, type Review } from "@/lib/reviews";
import { SALON } from "@/lib/site";

export function Reviews({ index = "03" }: { index?: string }) {
  return (
    <section id="bewertungen" className="bg-espresso text-paper overflow-hidden py-24 sm:py-32">
      <div className="container-page">
        <SectionHead index={index} label="Stimmen" dark>
          <span className="[&_em]:text-gold-light">
            „Bester Friseur <em>in Zähringen.“</em>
          </span>
        </SectionHead>

        <Reveal delay={0.1} className="mt-12 flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <a href={SALON.mapsUrl} target="_blank" rel="noopener" className="group flex items-end gap-4">
            <span className="text-gold-light font-serif text-[5rem] leading-[0.8]">
              {SALON.rating.value.toLocaleString("de-DE")}
            </span>
            <span className="text-paper/60 group-hover:text-paper pb-1 text-[0.875rem] transition-colors">
              <span className="text-gold block tracking-[0.15em]" aria-hidden>
                ★★★★★
              </span>
              {SALON.rating.count} Bewertungen auf Google →
            </span>
          </a>
          {REVIEWS.length === 0 && (
            <ul className="flex flex-wrap gap-2">
              {HIGHLIGHTS.map((h) => (
                <li key={h} className="border-paper/15 text-paper/75 rounded-full border px-4 py-2 text-[0.875rem]">
                  {h}
                </li>
              ))}
            </ul>
          )}
        </Reveal>
      </div>

      {REVIEWS.length > 0 && <Marquee reviews={REVIEWS} />}
    </section>
  );
}

/** Laufband: helle Karten auf dunklem Grund, pausiert bei Hover/Fokus. */
function Marquee({ reviews }: { reviews: Review[] }) {
  const loop = [...reviews, ...reviews];
  return (
    <div className="group mt-16 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)] motion-reduce:overflow-x-auto">
      <ul className="animate-marquee flex w-max gap-4 px-4 group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {loop.map((r, i) => (
          <li
            key={i}
            aria-hidden={i >= reviews.length}
            className="bg-paper text-ink w-[20rem] shrink-0 rounded-[var(--radius-card)] p-6 sm:w-[24rem]"
          >
            <span className="text-gold tracking-[0.12em]" aria-label={`${r.rating} von 5 Sternen`}>
              {"★".repeat(r.rating)}
            </span>
            <p className="mt-4 line-clamp-3">„{r.text}“</p>
            <p className="mt-4 text-[0.875rem] font-medium">
              {r.author}
              <span className="text-muted font-normal"> · Quelle: Google</span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

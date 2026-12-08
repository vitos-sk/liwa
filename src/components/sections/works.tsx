"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { SectionHead } from "@/components/section-head";
import { EASE } from "@/components/motion";
import { useMedia } from "@/lib/use-media";
import { SALON } from "@/lib/site";

type Shot = { src: string; alt: string; label: string; grid: string; ratio: string };

/**
 * Symbolbilder (CC0, siehe public/photos/CREDITS.md), bis der Salon eigene Fotos freigibt.
 * Desktop: redaktionelles Raster mit leichter Parallaxe. Handy: wischbare Reihe mit Vorschau auf das nächste Bild.
 */
const SHOTS: Shot[] = [
  {
    src: "/photos/salon.jpg",
    alt: "Heller Salon mit Pflanzen und Frisierstühlen",
    label: "Salon",
    grid: "lg:col-span-5 lg:row-span-2",
    ratio: "lg:aspect-auto lg:h-full",
  },
  {
    src: "/photos/damen.jpg",
    alt: "Friseurin schneidet einer Kundin die Haare",
    label: "Damen",
    grid: "lg:col-span-7",
    ratio: "lg:aspect-[16/10]",
  },
  {
    src: "/photos/blond.jpg",
    alt: "Lange, blonde Wellen von hinten",
    label: "Farbe",
    grid: "lg:col-span-4",
    ratio: "lg:aspect-[4/5]",
  },
  {
    src: "/photos/scheren.jpg",
    alt: "Friseurscheren an der Wand",
    label: "Werkzeug",
    grid: "lg:col-span-3",
    ratio: "lg:aspect-[3/5]",
  },
  {
    src: "/photos/schnitt.jpg",
    alt: "Präziser Schnitt mit Schere und Kamm",
    label: "Schnitt",
    grid: "lg:col-span-4",
    ratio: "lg:aspect-[4/3]",
  },
  {
    src: "/photos/werkzeug.jpg",
    alt: "Schere und Kamm",
    label: "Pflege",
    grid: "lg:col-span-4",
    ratio: "lg:aspect-[4/3]",
  },
  {
    src: "/photos/barber-fenster.jpg",
    alt: "Barber schneidet einem Kunden die Haare",
    label: "Barber",
    grid: "lg:col-span-4",
    ratio: "lg:aspect-[4/3]",
  },
];

export function Works() {
  const list = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);
  const inView = useInView(list, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();

  const step = () => {
    const el = list.current;
    const first = el?.firstElementChild as HTMLElement | null;
    return first ? first.offsetWidth + 12 : 1;
  };

  const onScroll = () => {
    const el = list.current;
    if (!el) return;
    setActive(Math.min(SHOTS.length - 1, Math.round(el.scrollLeft / step())));
  };

  const go = (dir: 1 | -1) => {
    setTouched(true);
    list.current?.scrollTo({ left: (active + dir) * step(), behavior: reduce ? "auto" : "smooth" });
  };

  // Einmaliges Anstupsen: zeigt ohne Worte, dass man wischen kann (nur Handy/Tablet).
  useEffect(() => {
    const el = list.current;
    if (!inView || !el || reduce || touched || window.matchMedia("(min-width: 1024px)").matches) return;
    const t1 = setTimeout(() => el.scrollTo({ left: 72, behavior: "smooth" }), 500);
    const t2 = setTimeout(() => el.scrollLeft < 100 && el.scrollTo({ left: 0, behavior: "smooth" }), 1300);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  return (
    <section id="arbeiten" className="section scroll-mt-20">
      <div className="container-page">
        <SectionHead
          index="01"
          label="Arbeiten"
          className="mb-10 sm:mb-14"
          aside={
            <a href={SALON.instagram} target="_blank" rel="noopener" className="link-arrow shrink-0">
              {SALON.instagramHandle} →
            </a>
          }
        >
          Schönheit, <em>im Detail.</em>
        </SectionHead>
      </div>

      <ul
        ref={list}
        onScroll={onScroll}
        onPointerDown={() => setTouched(true)}
        onTouchStart={() => setTouched(true)}
        className="flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto px-[12vw] pb-1 sm:scroll-px-8 sm:px-8 lg:mx-auto lg:grid lg:max-w-[76rem] lg:snap-none lg:auto-rows-auto lg:grid-cols-12 lg:gap-4 lg:overflow-visible [&::-webkit-scrollbar]:hidden"
        aria-label="Bilder aus dem Salon, zum Blättern wischen"
      >
        {SHOTS.map((s, i) => (
          <Tile key={s.src} shot={s} index={i} active={i === active} />
        ))}
      </ul>

      {/* Steuerung fürs Handy/Tablet: Zähler, Fortschritt, Pfeile */}
      <div className="container-page mt-6 flex items-center gap-4 lg:hidden">
        <p className="text-ink w-16 shrink-0 font-serif text-[1.0625rem] tabular-nums" aria-live="polite">
          <span className="sr-only">Bild </span>
          {String(active + 1).padStart(2, "0")}
          <span className="text-muted"> / {String(SHOTS.length).padStart(2, "0")}</span>
        </p>
        <div className="bg-line relative h-px flex-1 overflow-hidden" aria-hidden>
          <motion.span
            className="bg-rose absolute inset-y-0 left-0"
            initial={false}
            animate={{ width: `${((active + 1) / SHOTS.length) * 100}%` }}
            transition={{ duration: 0.5, ease: EASE }}
          />
        </div>
        <div className="flex shrink-0 gap-2">
          <ArrowButton dir={-1} disabled={active === 0} onClick={() => go(-1)} />
          <ArrowButton dir={1} disabled={active === SHOTS.length - 1} onClick={() => go(1)} />
        </div>
      </div>

      <div className="container-page mt-4 flex items-center justify-between gap-4">
        <AnimatePresence>
          {!touched && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-muted flex items-center gap-2 text-[0.8125rem] lg:hidden"
              aria-hidden
            >
              <motion.span
                animate={reduce ? undefined : { x: [0, 8, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              >
                ⟷
              </motion.span>
              Zum Blättern wischen
            </motion.p>
          )}
        </AnimatePresence>
        <p className="text-muted ml-auto text-[0.75rem] lg:ml-0">Symbolbilder · Eigene Fotos folgen</p>
      </div>
    </section>
  );
}

function ArrowButton({ dir, disabled, onClick }: { dir: 1 | -1; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === 1 ? "Nächstes Bild" : "Vorheriges Bild"}
      className="border-ink/15 hover:border-ink text-ink flex size-11 items-center justify-center rounded-md border transition-[border-color,opacity] disabled:opacity-30"
    >
      <svg viewBox="0 0 16 16" className={`size-4 ${dir === -1 ? "rotate-180" : ""}`} aria-hidden>
        <path
          d="M3 8h10M9 4l4 4-4 4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

function Tile({ shot, index, active }: { shot: Shot; index: number; active: boolean }) {
  // Parallaxe nur auf dem Desktop: auf dem Handy gar keine Scroll-Berechnung, ruhiges Wischen
  const desktop = useMedia("(min-width: 1024px)");

  return (
    <motion.li
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.9, ease: EASE, delay: (index % 3) * 0.08 }}
      className={`group relative w-[76vw] shrink-0 snap-center sm:w-[42vw] sm:snap-start lg:w-auto ${shot.grid}`}
    >
      {/* Handy: das mittige Bild ist voll, die Nachbarn treten leicht zurück */}
      <div
        data-active={active}
        className="ease-soft h-full transition-[transform,opacity] duration-500 max-sm:scale-[0.94] max-sm:opacity-55 max-sm:data-[active=true]:scale-100 max-sm:data-[active=true]:opacity-100"
      >
        <figure
          className={`bg-blush relative aspect-[4/5] h-full overflow-hidden rounded-[var(--radius-card)] ${shot.ratio}`}
        >
          {desktop ? <ParallaxImage shot={shot} /> : <TileImage shot={shot} />}
          {/* warmer Schleier: bindet fremde Fotos an die Palette */}
          <span
            aria-hidden
            className="from-espresso/45 absolute inset-0 bg-gradient-to-t via-transparent to-transparent"
          />
          <figcaption className="text-paper absolute bottom-4 left-5 flex items-baseline gap-3">
            <span className="font-serif text-[0.9375rem] italic opacity-70">0{index + 1}</span>
            <span className="text-[0.8125rem] font-medium tracking-[0.14em] uppercase">{shot.label}</span>
          </figcaption>
        </figure>
      </div>
    </motion.li>
  );
}

const IMG_CLS =
  "ease-soft object-cover saturate-[.82] sepia-[.12] transition-[transform,filter] duration-[1.2s] group-hover:scale-[1.04] group-hover:saturate-100 group-hover:sepia-0";

function TileImage({ shot }: { shot: Shot }) {
  return <Image src={shot.src} alt={shot.alt} fill sizes="(min-width: 640px) 42vw, 76vw" className={IMG_CLS} />;
}

function ParallaxImage({ shot }: { shot: Shot }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);
  return (
    <div ref={ref} className="absolute inset-0">
      <motion.div style={{ y }} className="absolute inset-[-8%]">
        <Image src={shot.src} alt={shot.alt} fill sizes="40vw" className={IMG_CLS} />
      </motion.div>
    </div>
  );
}

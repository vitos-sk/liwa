"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform } from "motion/react";
import { SectionHead } from "@/components/section-head";
import { EASE } from "@/components/motion";
import { SALON } from "@/lib/site";

type Shot = { src: string; alt: string; label: string; grid: string; ratio: string };

/**
 * Symbolbilder (CC0, siehe public/photos/CREDITS.md), bis der Salon eigene Fotos freigibt.
 * Desktop: redaktionelles Raster mit leichter Parallaxe. Handy: wischbare Reihe mit Vorschau auf das nächste Bild.
 */
const SHOTS: Shot[] = [
  {
    src: "/photos/barber-fenster.jpg",
    alt: "Barber schneidet einem Kunden die Haare, Blick durchs Fenster",
    label: "Barber",
    grid: "lg:col-span-5 lg:row-span-2",
    ratio: "lg:aspect-auto lg:h-full",
  },
  {
    src: "/photos/schnitt.jpg",
    alt: "Präziser Schnitt mit Schere und Kamm",
    label: "Schnitt",
    grid: "lg:col-span-7",
    ratio: "lg:aspect-[16/10]",
  },
  {
    src: "/photos/damen.jpg",
    alt: "Friseurin schneidet einer Kundin die Haare",
    label: "Damen",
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
    src: "/photos/blond.jpg",
    alt: "Lange, blonde Wellen von hinten",
    label: "Farbe",
    grid: "lg:col-span-4",
    ratio: "lg:aspect-[4/3]",
  },
  {
    src: "/photos/fade.jpg",
    alt: "Fade-Schnitt mit der Haarschneidemaschine",
    label: "Fade",
    grid: "lg:col-span-4",
    ratio: "lg:aspect-[4/3]",
  },
  {
    src: "/photos/salon.jpg",
    alt: "Heller Salon mit Pflanzen und Frisierstühlen",
    label: "Salon",
    grid: "lg:col-span-4",
    ratio: "lg:aspect-[4/3]",
  },
];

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
          Handwerk, <em>ganz nah.</em>
        </SectionHead>
      </div>

      <ul
        className="container-page flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto pb-2 sm:scroll-px-8 lg:grid lg:snap-none lg:auto-rows-auto lg:grid-cols-12 lg:gap-4 lg:overflow-visible [&::-webkit-scrollbar]:hidden"
        aria-label="Bilder aus dem Salon"
      >
        {SHOTS.map((s, i) => (
          <Tile key={s.src} shot={s} index={i} />
        ))}
      </ul>

      <p className="container-page text-muted mt-6 text-[0.75rem]">Symbolbilder · Eigene Fotos aus dem Salon folgen.</p>
    </section>
  );
}

function Tile({ shot, index }: { shot: Shot; index: number }) {
  const ref = useRef<HTMLLIElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);

  return (
    <motion.li
      ref={ref}
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.9, ease: EASE, delay: (index % 3) * 0.08 }}
      className={`group relative w-[78%] shrink-0 snap-start sm:w-[46%] lg:w-auto ${shot.grid}`}
    >
      <figure className={`bg-sand relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] ${shot.ratio}`}>
        <motion.div style={{ y }} className="absolute inset-[-8%]">
          <Image
            src={shot.src}
            alt={shot.alt}
            fill
            sizes="(min-width: 1024px) 40vw, 80vw"
            className="ease-soft object-cover saturate-[.82] sepia-[.12] transition-[transform,filter] duration-[1.2s] group-hover:scale-[1.04] group-hover:saturate-100 group-hover:sepia-0"
          />
        </motion.div>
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
    </motion.li>
  );
}

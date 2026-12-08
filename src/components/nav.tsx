"use client";

import { useState } from "react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { Logo } from "./logo";
import { EASE } from "./motion";

/**
 * Nur Logo und eine Aktion. Versteckt sich beim Runterscrollen, kommt beim Hochscrollen zurück.
 */
export function Nav() {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 160);
    setSolid(y > 24);
  });

  return (
    <motion.header
      className="sticky top-3 z-50 px-3 sm:top-4 sm:px-6"
      animate={{ y: hidden ? "-140%" : "0%" }}
      transition={{ duration: 0.4, ease: EASE }}
    >
      <nav
        aria-label="Hauptnavigation"
        className={`ease-soft mx-auto flex h-14 max-w-[76rem] items-center justify-between rounded-full border pr-2 pl-5 transition-[background-color,border-color,box-shadow] duration-500 ${
          solid
            ? "bg-paper/75 border-white/60 shadow-[0_12px_40px_-24px_rgba(42,34,28,0.35)] backdrop-blur-xl"
            : "border-transparent"
        }`}
      >
        <a href="#top" aria-label="LIWA, zum Seitenanfang">
          <Logo className="text-[2.25rem]" />
        </a>
        <a href="#termin" className="btn btn-gold btn-sm">
          Termin
        </a>
      </nav>
    </motion.header>
  );
}

export function PhoneIcon({ className = "size-[18px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden>
      <path
        d="M6.6 2.8l1.5 3.3a1 1 0 01-.2 1.1L6.6 8.5a10 10 0 004.9 4.9l1.3-1.3a1 1 0 011.1-.2l3.3 1.5a1 1 0 01.6 1v2.3a1.5 1.5 0 01-1.6 1.5C9.4 17.7 2.3 10.6 2.5 3.8A1.5 1.5 0 014 2.2h1.6a1 1 0 011 .6z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

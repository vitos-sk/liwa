"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { SALON } from "@/lib/site";
import { PhoneIcon } from "./nav";
import { EASE } from "./motion";

/**
 * Buchen im Daumenbereich (nur Mobil). Ausgeblendet, solange Buchungs-Widget oder Footer sichtbar sind.
 */
export function MobileCta() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const targets = [document.getElementById("termin"), document.querySelector("footer")].filter(
      (el): el is HTMLElement => el !== null,
    );
    const visible = new Set<Element>();
    const update = () => setShow(visible.size === 0 && window.scrollY > 200);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
        update();
      },
      { threshold: 0.15 },
    );
    targets.forEach((t) => io.observe(t));
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: "120%" }}
          animate={{ y: 0 }}
          exit={{ y: "120%" }}
          transition={{ duration: 0.45, ease: EASE }}
          className="fixed inset-x-0 bottom-0 z-40 flex gap-2 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden"
        >
          <a
            href={SALON.phoneHref}
            aria-label={`Anrufen: ${SALON.phone}`}
            className="btn border-ink/10 bg-paper/90 shrink-0 border px-4 shadow-[0_8px_32px_-12px_rgba(42,34,28,0.4)] backdrop-blur-xl"
          >
            <PhoneIcon />
          </a>
          <a href="#termin" className="btn btn-gold flex-1 shadow-[0_8px_32px_-12px_rgba(42,34,28,0.5)]">
            Termin buchen
          </a>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { PhoneIcon } from "./nav";
import { EASE } from "./motion";
import { PhoneLink } from "./phone-link";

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
    // Nur bei Änderung neu rendern, Scroll-Prüfung höchstens einmal pro Frame
    let frame = 0;
    const compute = () => {
      frame = 0;
      const next = visible.size === 0 && window.scrollY > 200;
      setShow((s) => (s === next ? s : next));
    };
    const update = () => {
      if (!frame) frame = requestAnimationFrame(compute);
    };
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
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
    };
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ transform: "translate3d(0,120%,0)" }}
          animate={{ transform: "translate3d(0,0px,0)" }}
          exit={{ transform: "translate3d(0,120%,0)" }}
          transition={{ duration: 0.45, ease: EASE }}
          className="mobile-cta fixed inset-x-0 bottom-0 z-40 flex gap-2 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden"
        >
          <PhoneLink className="btn border-ink/10 bg-paper shrink-0 border px-4 shadow-[0_8px_24px_-12px_rgba(42,34,28,0.35)]">
            <PhoneIcon />
          </PhoneLink>
          <a href="#termin" className="btn btn-primary flex-1 shadow-[0_8px_32px_-12px_rgba(42,34,28,0.5)]">
            Termin buchen
          </a>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { SALON } from "@/lib/site";
import { LogoHorizontal } from "./logo";
import { EASE } from "./motion";
import { PhoneLink } from "./phone-link";

export type NavLink = { href: `#${string}`; label: string };

const BASE_LINKS: NavLink[] = [
  { href: "#arbeiten", label: "Arbeiten" },
  { href: "#leistungen", label: "Preise" },
  { href: "#bewertungen", label: "Bewertungen" },
  { href: "#anfahrt", label: "Anfahrt" },
];

/**
 * Logo, Anker zu den Abschnitten, eine Aktion. Der aktive Abschnitt wird markiert.
 * Versteckt sich beim Runterscrollen; auf dem Handy öffnet ein Menü die Anker in groß.
 */
export function Nav({ withNews = false }: { withNews?: boolean }) {
  const links = withNews
    ? [...BASE_LINKS.slice(0, 2), { href: "#aktuelles", label: "Aktuelles" } as NavLink, ...BASE_LINKS.slice(2)]
    : BASE_LINKS;

  const { scrollY } = useScroll();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const active = useActiveSection(links);

  // Die Leiste bleibt ruhig stehen (kein Ein- und Ausfahren); nur der Hintergrund kommt beim Scrollen dazu.
  useMotionValueEvent(scrollY, "change", (y) => {
    const next = y > 8;
    setSolid((s) => (s === next ? s : next));
  });

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b transition-[background-color,border-color] duration-300 ${
          solid || open ? "bg-cream border-line/80 lg:bg-cream/90 lg:backdrop-blur-md" : "border-transparent"
        }`}
      >
        <nav aria-label="Hauptnavigation" className="container-page flex h-16 items-center justify-between gap-4">
          <a
            href="#top"
            aria-label="LIWA, zum Seitenanfang"
            className="shrink-0 rounded-md"
            onClick={() => setOpen(false)}
          >
            <LogoHorizontal />
          </a>

          <ul className="hidden items-center lg:flex">
            {links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  aria-current={active === l.href ? "true" : undefined}
                  className={`relative flex h-16 items-center px-4 text-[0.9375rem] transition-colors duration-300 ${
                    active === l.href ? "text-ink" : "text-muted hover:text-ink"
                  }`}
                >
                  {l.label}
                  {active === l.href && (
                    <motion.span
                      layoutId="nav-active"
                      className="bg-rose absolute inset-x-4 bottom-0 h-px"
                      transition={{ type: "spring", stiffness: 400, damping: 36 }}
                    />
                  )}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-1.5">
            <a href="#termin" className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>
              Termin
            </a>
            <button
              type="button"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Menü schließen" : "Menü öffnen"}
              onClick={() => setOpen((v) => !v)}
              className="hover:bg-cream flex size-11 items-center justify-center rounded-md transition-colors lg:hidden"
            >
              {/* Zwei Linien, nur transform: läuft auf der Grafikkarte, ohne Layout-Neuberechnung */}
              <span className="relative block h-3 w-5" aria-hidden>
                <span
                  className={`bg-ink absolute top-1/2 left-0 h-[1.5px] w-full rounded-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    open ? "-translate-y-1/2 rotate-45" : "-translate-y-[6px]"
                  }`}
                />
                <span
                  className={`bg-ink absolute top-1/2 left-0 h-[1.5px] w-full rounded-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    open ? "-translate-y-1/2 -rotate-45" : "translate-y-[4.5px]"
                  }`}
                />
              </span>
            </button>
          </div>
        </nav>
      </header>

      <MobileMenu open={open} onClose={() => setOpen(false)} links={links} active={active} />
    </>
  );
}

function MobileMenu({
  open,
  onClose,
  links,
  active,
}: {
  open: boolean;
  onClose: () => void;
  links: NavLink[];
  active: string | null;
}) {
  const panel = useRef<HTMLDivElement>(null);

  // Scroll sperren (ohne Sprung), Escape schließt, Fokus bleibt im Menü
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    // Signal für andere fixierte Elemente (untere Leiste), sich auszublenden
    html.setAttribute("data-menu-open", "");
    panel.current?.querySelector<HTMLElement>("a,button")?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>("a,button")];
      const [a, z] = [items[0], items[items.length - 1]];
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault();
        z.focus();
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault();
        a.focus();
      }
    };
    const onResize = () => window.innerWidth >= 1024 && onClose();
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      html.style.overflow = prev;
      html.removeAttribute("data-menu-open");
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open, onClose]);

  // Erst Menü schließen, dann sanft scrollen: sonst kämpfen Animation und Scroll gegeneinander.
  const goTo = (href: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    onClose();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      document.getElementById(href.slice(1))?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", href);
    }, 200);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="mobile-menu"
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-label="Menü"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.2 } }}
          exit={{ opacity: 0, transition: { duration: 0.18 } }}
          className="bg-cream fixed inset-0 z-40 flex flex-col overscroll-contain px-6 pt-24 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:hidden"
        >
          <nav aria-label="Abschnitte" className="flex-1">
            <ul className="flex flex-col">
              {links.map((l, i) => (
                <motion.li
                  key={l.href}
                  initial={{ opacity: 0, transform: "translate3d(0,12px,0)" }}
                  animate={{ opacity: 1, transform: "translate3d(0,0px,0)" }}
                  transition={{ duration: 0.35, ease: EASE, delay: 0.03 + i * 0.035 }}
                  className="border-line border-b"
                >
                  <a
                    href={l.href}
                    onClick={goTo(l.href)}
                    aria-current={active === l.href ? "true" : undefined}
                    className="flex items-baseline justify-between py-4 font-serif text-[2.5rem] leading-none"
                  >
                    {l.label}
                    <span className="text-muted font-sans text-[0.8125rem] tabular-nums" aria-hidden>
                      0{i + 1}
                    </span>
                  </a>
                </motion.li>
              ))}
            </ul>
          </nav>

          <motion.div
            initial={{ opacity: 0, transform: "translate3d(0,8px,0)" }}
            animate={{ opacity: 1, transform: "translate3d(0,0px,0)" }}
            transition={{ duration: 0.35, ease: EASE, delay: 0.15 }}
            className="flex flex-col gap-3"
          >
            <a href="#termin" onClick={goTo("#termin")} className="btn btn-primary w-full">
              Termin buchen
            </a>
            <PhoneLink className="btn btn-ghost w-full">
              <PhoneIcon /> {SALON.phone}
            </PhoneLink>
            <p className="text-muted mt-2 text-center text-[0.8125rem]">{SALON.street} · Mo – Sa 09 – 18 Uhr</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Welcher Abschnitt ist gerade im Blick? (Mitte des Viewports) */
function useActiveSection(links: NavLink[]) {
  const [active, setActive] = useState<string | null>(null);
  const key = links.map((l) => l.href).join();

  useEffect(() => {
    const els = key
      .split(",")
      .map((h) => document.getElementById(h.slice(1)))
      .filter((el): el is HTMLElement => el !== null);
    const visible = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) =>
          e.isIntersecting ? visible.set(e.target.id, e.intersectionRatio) : visible.delete(e.target.id),
        );
        const top = els.find((el) => visible.has(el.id));
        setActive(top ? `#${top.id}` : null);
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [key]);

  return active;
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

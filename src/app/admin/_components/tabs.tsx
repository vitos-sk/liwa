"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";

const TABS = [
  { href: "/admin", label: "Termine" },
  { href: "/admin/warteliste", label: "Warteliste" },
  { href: "/admin/bewertungen", label: "Bewertungen" },
  { href: "/admin/leistungen", label: "Leistungen" },
  { href: "/admin/aktuelles", label: "Aktuelles" },
  { href: "/admin/einstellungen", label: "Einstellungen" },
] as const;

export function AdminTabs() {
  const path = usePathname();
  if (path.startsWith("/admin/login")) return null;
  const active = TABS.findLast((t) => path === t.href || (t.href !== "/admin" && path.startsWith(t.href)))?.href;

  return (
    <nav aria-label="Verwaltung" className="container-page">
      <ul className="bg-paper/70 -mx-1 flex [scrollbar-width:none] gap-1 overflow-x-auto rounded-md p-1 [&::-webkit-scrollbar]:hidden">
        {TABS.map((t) => (
          <li key={t.href} className="shrink-0">
            <Link
              href={t.href}
              aria-current={active === t.href ? "page" : undefined}
              className={`relative block rounded-md px-4 py-2 text-[0.9375rem] transition-colors ${active === t.href ? "text-paper" : "text-muted hover:text-ink"}`}
            >
              {active === t.href && (
                <motion.span
                  layoutId="admin-tab"
                  className="bg-ink absolute inset-0 rounded-md"
                  transition={{ type: "spring", stiffness: 450, damping: 38 }}
                />
              )}
              <span className="relative">{t.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

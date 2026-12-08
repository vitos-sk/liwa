import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogoHorizontal } from "@/components/logo";
import { AdminTabs } from "./_components/tabs";

export const metadata: Metadata = {
  title: { default: "Verwaltung", template: "%s · Verwaltung LIWA" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="bg-cream min-h-dvh">
      <header className="container-page flex h-20 items-center justify-between gap-4">
        <Link href="/admin" aria-label="Verwaltung, Übersicht">
          <LogoHorizontal />
        </Link>
        <Link href="/" className="text-muted hover:text-ink text-[0.875rem]">
          Zur Website →
        </Link>
      </header>
      <Suspense
        fallback={
          <div className="container-page">
            <div className="bg-paper/70 h-12 rounded-full" />
          </div>
        }
      >
        <AdminTabs />
      </Suspense>
      <main id="inhalt" className="container-page max-w-[56rem] pt-10 pb-24">
        {children}
      </main>
    </div>
  );
}

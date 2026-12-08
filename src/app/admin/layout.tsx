import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";

export const metadata: Metadata = {
  title: "Verwaltung",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="bg-cream min-h-dvh">
      <header className="container-page flex h-20 items-center justify-between">
        <Link href="/admin" className="flex items-baseline gap-3">
          <Logo className="text-[2rem]" />
          <span className="text-caption text-muted tracking-[0.14em] uppercase">Termine</span>
        </Link>
        <Link href="/" className="text-muted hover:text-ink text-[0.875rem]">
          Zur Website
        </Link>
      </header>
      <main className="container-page max-w-[52rem] pt-8 pb-24">{children}</main>
    </div>
  );
}

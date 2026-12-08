import Link from "next/link";
import { LogoMark } from "@/components/logo";
import { SALON } from "@/lib/site";

export default function NotFound() {
  return (
    <main className="container-page flex min-h-dvh flex-col items-center justify-center py-24 text-center">
      <LogoMark size={56} />
      <p className="text-muted mt-10 font-serif text-[1.25rem] italic">404</p>
      <h1 className="text-h2 mt-2">
        Diese Seite <em>gibt es nicht.</em>
      </h1>
      <p className="text-muted mt-6 max-w-[26rem]">
        Vielleicht hat sich die Adresse geändert. Ihren Termin buchen Sie direkt auf der Startseite.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link href="/#termin" className="btn btn-gold">
          Termin buchen
        </Link>
        <a href={SALON.phoneHref} className="btn btn-ghost">
          {SALON.phone}
        </a>
      </div>
    </main>
  );
}

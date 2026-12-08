import Link from "next/link";
import { Reveal } from "./motion";
import { IS_DRAFT, SALON } from "@/lib/site";
import { PhoneLink } from "./phone-link";

export function Footer() {
  return (
    <footer className="text-muted overflow-hidden pt-8 pb-28 text-[0.875rem] lg:pb-10">
      <div className="container-page">
        <div className="border-line flex flex-col gap-6 border-t pt-8 sm:flex-row sm:justify-between">
          <p>
            {SALON.street}, {SALON.zip} Freiburg · <PhoneLink className="tap hover:text-ink" />
          </p>
          <nav className="flex flex-wrap gap-x-6 gap-y-1" aria-label="Weitere Seiten">
            <a href={SALON.instagram} target="_blank" rel="noopener" className="tap hover:text-ink">
              Instagram
            </a>
            <Link href="/aktuelles" className="tap hover:text-ink">
              Aktuelles
            </Link>
            <Link href="/impressum" className="tap hover:text-ink">
              Impressum
            </Link>
            <Link href="/datenschutz" className="tap hover:text-ink">
              Datenschutz
            </Link>
          </nav>
        </div>
      </div>

      {/* Großes Logo als Schlusspunkt */}
      <Reveal y={80} className="container-page">
        <p
          aria-hidden
          className="from-gold to-gold-deep font-script mt-4 bg-gradient-to-b bg-clip-text pt-[0.15em] pb-[0.2em] text-center text-[clamp(9rem,34vw,30rem)] leading-[1] text-transparent select-none"
        >
          Liwa
        </p>
      </Reveal>

      <p className="container-page text-muted/70 text-center text-[0.75rem]">
        © {SALON.name} · {SALON.slogan}
        {IS_DRAFT && " · Design-Entwurf"}
      </p>
    </footer>
  );
}

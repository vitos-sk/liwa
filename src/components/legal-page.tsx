import Link from "next/link";
import { Logo } from "./logo";
import { DraftBar } from "./draft-bar";

/** Ruhiges Layout für Textseiten (Impressum, Datenschutz, Storno). */
export function SimplePage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <DraftBar />
      <header className="container-page flex h-20 items-center justify-between">
        <Link href="/" aria-label="Zur Startseite">
          <Logo className="text-[2.25rem]" />
        </Link>
        <Link href="/" className="text-muted hover:text-ink text-[0.9375rem] transition-colors">
          ← Zurück
        </Link>
      </header>
      <main className="container-page max-w-[44rem] pt-12 pb-32">
        <h1 className="text-h2">{title}</h1>
        <div className="text-ink/85 [&_a]:text-gold-deep [&_h2]:text-ink [&_mark]:bg-gold/20 [&_mark]:text-ink mt-12 space-y-4 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-12 [&_h2]:font-serif [&_h2]:text-[1.75rem] [&_mark]:rounded [&_mark]:px-1 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
          {children}
        </div>
      </main>
    </>
  );
}

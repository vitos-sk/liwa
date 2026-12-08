const WORDS = ["Balayage", "Damen", "Braut", "Kosmetik", "Kinder", "Herren", "Barber"];

/**
 * Die Leistungen als ruhig laufende Typo-Zeile. Reine CSS-Animation (transform),
 * läuft auf der Grafikkarte und ruckelt nicht beim Scrollen. Bei "Bewegung reduzieren" steht sie still.
 */
export function KineticLine() {
  const row = (hidden: boolean) => (
    <span className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {WORDS.map((w, i) => (
        <span key={w} className="flex items-center gap-[0.35em] pr-[0.35em]">
          <span className={i % 2 ? "text-rose italic" : ""}>{w}</span>
          <span className="bg-gold inline-block size-[0.12em] rounded-full" aria-hidden />
        </span>
      ))}
    </span>
  );

  return (
    <section aria-label="Leistungen im Überblick" className="overflow-hidden py-8 sm:py-16">
      <p className="sr-only">{WORDS.join(", ")}</p>
      <div
        aria-hidden
        className="flex w-max font-serif text-[clamp(4rem,2rem+9vw,10rem)] leading-none tracking-[-0.02em] whitespace-nowrap will-change-transform motion-safe:animate-[marquee_45s_linear_infinite]"
      >
        {row(false)}
        {row(true)}
      </div>
    </section>
  );
}

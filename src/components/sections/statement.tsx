const TEXT =
  "Wir nehmen uns Zeit für Sie. Ein Schnitt, der zu Ihnen passt, Farbe, die strahlt, und ein Team, bei dem sich die ganze Familie wohlfühlt.";

/**
 * Text, der sich beim Scrollen Wort für Wort einfärbt. Reines CSS (scroll-driven animations):
 * der Browser rechnet es neben dem Scrollen, ohne JavaScript. Ältere Browser zeigen den Text einfach fertig.
 */
export function Statement() {
  const words = TEXT.split(" ");
  return (
    <section className="py-14 sm:py-24 lg:py-32" aria-label="Über LIWA">
      <div className="container-page max-w-[60rem]">
        <p className="statement font-serif text-[clamp(1.875rem,1.2rem+2.6vw,3.25rem)] leading-[1.18] font-medium">
          {words.map((w, i) => {
            const start = Math.round((i / words.length) * 70);
            return (
              <span key={i}>
                <span
                  className="statement-word"
                  style={{ "--r0": `${start}%`, "--r1": `${start + 12}%` } as React.CSSProperties}
                >
                  {w}
                </span>{" "}
              </span>
            );
          })}
        </p>
        <p
          className="reveal font-script text-gold-deep mt-6 text-[clamp(2rem,1.6rem+1.5vw,2.75rem)] leading-none sm:mt-8"
          style={{ "--rise": "0px" } as React.CSSProperties}
        >
          Ihr Liwa-Team
        </p>
      </div>
    </section>
  );
}

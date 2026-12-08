/**
 * Einfacher Text aus der Verwaltung → sauberes HTML, ohne HTML-Eingabe (sicher).
 * Leerzeile = neuer Absatz, "## " = Zwischenüberschrift, "- " = Aufzählung.
 */
export function RichText({ text }: { text: string }) {
  const blocks = text
    .replace(/\r\n/g, "\n")
    .trim()
    .split(/\n{2,}/);
  return (
    <>
      {blocks.map((b, i) => {
        const lines = b.split("\n");
        if (b.startsWith("## ")) return <h2 key={i}>{b.slice(3)}</h2>;
        if (lines.every((l) => l.startsWith("- ")))
          return (
            <ul key={i}>
              {lines.map((l, j) => (
                <li key={j}>{l.slice(2)}</li>
              ))}
            </ul>
          );
        return (
          <p key={i}>
            {lines.map((l, j) => (
              <span key={j}>
                {j > 0 && <br />}
                {l}
              </span>
            ))}
          </p>
        );
      })}
    </>
  );
}

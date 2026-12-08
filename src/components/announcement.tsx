/** Hinweis aus der Verwaltung (z. B. Urlaub, neue Öffnungszeiten). */
export function Announcement({ text }: { text: string }) {
  return (
    <div role="note" className="bg-gold-light/60 text-ink px-4 py-2.5 text-center text-[0.875rem]">
      <span className="bg-gold-deep mr-2 inline-block size-1.5 -translate-y-px rounded-full align-middle" aria-hidden />
      {text}
    </div>
  );
}

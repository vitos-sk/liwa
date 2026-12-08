import { IS_DRAFT } from "@/lib/site";

/** Ehrlich: Solange der Salon nicht zugestimmt hat, ist dies ein Entwurf. */
export function DraftBar() {
  if (!IS_DRAFT) return null;
  return (
    <div className="bg-espresso text-paper/70 px-4 py-2 text-center text-[0.75rem] tracking-wide">
      Design-Entwurf · keine offizielle Website von LIWA
    </div>
  );
}

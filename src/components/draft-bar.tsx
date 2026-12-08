import { IS_DRAFT } from "@/lib/site";

/** Ehrlich, aber leise: Solange der Salon nicht zugestimmt hat, ist dies ein Entwurf. */
export function DraftBar() {
  if (!IS_DRAFT) return null;
  return (
    <div className="bg-blush text-rose px-4 py-1.5 text-center text-[0.6875rem] tracking-[0.12em] uppercase">
      Design-Entwurf
    </div>
  );
}

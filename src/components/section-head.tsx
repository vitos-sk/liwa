import { Reveal } from "./motion";

type Props = {
  index: string;
  label: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
  dark?: boolean;
  className?: string;
};

/** Redaktioneller Abschnittskopf: (01) ── Label, darunter die Überschrift. */
export function SectionHead({ index, label, children, aside, dark, className = "" }: Props) {
  return (
    <Reveal className={className}>
      <div
        className={`text-caption flex items-center gap-4 tracking-[0.16em] uppercase ${dark ? "text-paper/50" : "text-muted"}`}
      >
        <span className="font-serif text-[1rem] tracking-normal normal-case italic">({index})</span>
        <span className={`h-px w-12 ${dark ? "bg-paper/20" : "bg-ink/20"}`} />
        <span>{label}</span>
      </div>
      <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="text-h2">{children}</h2>
        {aside}
      </div>
    </Reveal>
  );
}

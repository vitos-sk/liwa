type Props = { className?: string };

/** Wortmarke: Schreibschrift nur hier, nirgends sonst. */
export function Logo({ className = "" }: Props) {
  return (
    <span className={`font-script text-gold-deep leading-none ${className}`} aria-label="LIWA">
      Liwa
    </span>
  );
}

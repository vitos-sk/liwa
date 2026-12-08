import Image from "next/image";

const TONES = {
  1: ["#efe6d8", "#d8c4a6"],
  2: ["#e6ddd1", "#bfae98"],
  3: ["#f1e4cf", "#d4b07c"],
  4: ["#f3ece4", "#dccbbb"],
  5: ["#ece3da", "#c9b3a0"],
} as const;

type Props = {
  /** Echtes Foto (nach Freigabe durch den Salon). Ohne src: eleganter Platzhalter. */
  src?: string;
  alt: string;
  tone?: keyof typeof TONES;
  className?: string;
  sizes?: string;
  priority?: boolean;
};

export function Photo({ src, alt, tone = 1, className = "", sizes = "100vw", priority }: Props) {
  if (src) {
    return (
      <div className={`bg-sand relative overflow-hidden ${className}`}>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      </div>
    );
  }
  const [a, b] = TONES[tone];
  return (
    <div
      role="img"
      aria-label={`Platzhalter: ${alt}`}
      className={`ph ${className}`}
      style={{ "--ph-a": a, "--ph-b": b } as React.CSSProperties}
    >
      <span className="text-caption text-ink/40 absolute bottom-4 left-4 tracking-[0.14em] uppercase">{alt}</span>
    </div>
  );
}

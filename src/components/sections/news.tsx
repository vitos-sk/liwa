import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/motion";
import { SectionHead } from "@/components/section-head";
import type { Post } from "@/lib/content";
import { formatPostDate, isLibraryPhoto } from "@/lib/photos";

/** Neuigkeiten aus der Verwaltung: die letzten drei Beiträge. */
export function News({ posts }: { posts: Post[] }) {
  return (
    <section id="aktuelles" className="scroll-mt-20 py-24 sm:py-32">
      <div className="container-page">
        <SectionHead
          index="03"
          label="Aktuelles"
          className="mb-12"
          aside={
            <Link href="/aktuelles" className="link-arrow shrink-0">
              Alle Beiträge →
            </Link>
          }
        >
          Neu <em>bei uns.</em>
        </SectionHead>

        <ul className="grid gap-x-6 gap-y-12 md:grid-cols-3">
          {posts.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.08}>
              <PostCard post={p} />
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function PostCard({ post: p }: { post: Post }) {
  return (
    <li className="group relative list-none">
      {isLibraryPhoto(p.cover) && (
        <div className="bg-sand relative mb-5 aspect-[4/3] overflow-hidden rounded-[var(--radius-card)]">
          <Image
            src={p.cover!}
            alt=""
            fill
            sizes="(min-width: 768px) 33vw, 100vw"
            className="ease-soft object-cover saturate-[.85] sepia-[.1] transition-transform duration-700 group-hover:scale-[1.04]"
          />
        </div>
      )}
      <p className="text-muted text-[0.8125rem]">
        <time dateTime={p.published_at ?? undefined}>{formatPostDate(p.published_at)}</time>
      </p>
      <h3 className="mt-2 font-serif text-[1.75rem] leading-tight">
        <Link href={`/aktuelles/${p.slug}`} className="after:absolute after:inset-0 after:content-['']">
          {p.title}
        </Link>
      </h3>
      {p.excerpt && <p className="text-muted mt-2 line-clamp-3">{p.excerpt}</p>}
      <span
        className="text-gold-deep mt-3 inline-block text-[0.875rem] transition-transform duration-300 group-hover:translate-x-1"
        aria-hidden
      >
        Weiterlesen →
      </span>
    </li>
  );
}

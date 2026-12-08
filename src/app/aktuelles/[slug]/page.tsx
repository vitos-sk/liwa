import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SimplePage } from "@/components/legal-page";
import { RichText } from "@/components/rich-text";
import { getPost } from "@/lib/content";
import { formatPostDate, isLibraryPhoto } from "@/lib/photos";

export async function generateMetadata({ params }: PageProps<"/aktuelles/[slug]">): Promise<Metadata> {
  const post = await getPost((await params).slug);
  return post ? { title: post.title, description: post.excerpt ?? undefined } : { title: "Aktuelles" };
}

export default function PostPage({ params }: PageProps<"/aktuelles/[slug]">) {
  return (
    <Suspense
      fallback={
        <SimplePage title=" ">
          <p className="text-muted">Lädt …</p>
        </SimplePage>
      }
    >
      <Post params={params} />
    </Suspense>
  );
}

async function Post({ params }: Pick<PageProps<"/aktuelles/[slug]">, "params">) {
  const post = await getPost((await params).slug);
  if (!post) notFound();
  return (
    <SimplePage title={post.title} eyebrow={formatPostDate(post.published_at)}>
      {isLibraryPhoto(post.cover) && (
        <div className="bg-sand relative mb-10 aspect-[16/10] overflow-hidden rounded-[var(--radius-card)]">
          <Image
            src={post.cover!}
            alt=""
            fill
            priority
            sizes="(min-width: 768px) 44rem, 100vw"
            className="object-cover saturate-[.85] sepia-[.1]"
          />
        </div>
      )}
      {post.excerpt && <p className="text-lead text-ink">{post.excerpt}</p>}
      <RichText text={post.body} />
      <p className="pt-10">
        <Link href="/#termin" className="btn btn-primary no-underline!">
          Termin buchen
        </Link>
      </p>
    </SimplePage>
  );
}

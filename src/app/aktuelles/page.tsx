import type { Metadata } from "next";
import Link from "next/link";
import { SimplePage } from "@/components/legal-page";
import { PostCard } from "@/components/sections/news";
import { getPosts } from "@/lib/content";

export const metadata: Metadata = {
  title: "Aktuelles",
  description: "Neuigkeiten von LIWA Friseur & Kosmetik in Freiburg-Zähringen.",
};

export default async function NewsPage() {
  const posts = await getPosts(50);
  return (
    <SimplePage title="Aktuelles" wide>
      {posts.length === 0 ? (
        <p className="text-muted">
          Noch keine Beiträge. <Link href="/#termin">Termin buchen</Link>
        </p>
      ) : (
        <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </ul>
      )}
    </SimplePage>
  );
}

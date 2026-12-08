import type { Metadata } from "next";
import { ADMIN_LIVE } from "@/lib/admin-mode";
import { Suspense } from "react";
import { DemoPostEditorRoute } from "../../_demo/demo-routes";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PHOTO_LIBRARY } from "@/lib/photos";
import { deletePostAction, savePostAction } from "../../actions";
import { AdminGate } from "../../_components/gate";
import { AdminForm, Submit } from "../../_components/form";
import { inputCls as baseInput, labelCls } from "../../_components/styles";

const inputCls = baseInput.replace("bg-cream", "bg-paper");

export const metadata: Metadata = { title: "Beitrag" };

type Post = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  body: string;
  cover: string | null;
  published: boolean;
};

export default function EditPostPage({ params, searchParams }: PageProps<"/admin/aktuelles/[id]">) {
  if (!ADMIN_LIVE)
    return (
      <Suspense>
        <DemoPostEditorRoute />
      </Suspense>
    );
  return (
    <AdminGate>
      {async (staff) => {
        const { id } = await params;
        const { neu } = await searchParams;
        let post: Post | null = null;
        if (id !== "neu") {
          if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
          const { data } = await staff.supabase
            .from("posts")
            .select("id, title, slug, excerpt, body, cover, published")
            .eq("id", id)
            .maybeSingle();
          if (!data) notFound();
          post = data as Post;
        }

        return (
          <div>
            <Link href="/admin/aktuelles" className="text-muted hover:text-ink text-[0.875rem]">
              ← Alle Beiträge
            </Link>
            <h1 className="mt-4 text-[clamp(2rem,1.6rem+2vw,3rem)] leading-none">
              {post ? "Beitrag bearbeiten" : "Neuer Beitrag"}
            </h1>
            {neu && (
              <p className="bg-gold/15 text-gold-deep mt-4 inline-block rounded-md px-3 py-1 text-[0.875rem]">
                Gespeichert ✓
              </p>
            )}

            <AdminForm action={savePostAction} className="mt-8 flex flex-col gap-5">
              <input type="hidden" name="id" value={post?.id ?? ""} />
              <label className={labelCls}>
                Titel
                <input
                  name="title"
                  required
                  maxLength={140}
                  defaultValue={post?.title}
                  className={`${inputCls} h-14 font-serif text-[1.5rem]`}
                />
              </label>
              <label className={labelCls}>
                Kurztext (erscheint in der Übersicht, max. 300 Zeichen)
                <textarea
                  name="excerpt"
                  maxLength={300}
                  rows={2}
                  defaultValue={post?.excerpt ?? ""}
                  className={`${inputCls} h-auto py-3`}
                />
              </label>
              <label className={labelCls}>
                Text
                <span className="text-muted/80 block text-[0.75rem]">
                  Leerzeile = neuer Absatz · „## “ = Zwischenüberschrift · „- “ = Aufzählung
                </span>
                <textarea
                  name="body"
                  rows={12}
                  maxLength={20000}
                  defaultValue={post?.body ?? ""}
                  className={`${inputCls} h-auto py-3 leading-relaxed`}
                />
              </label>

              <fieldset>
                <legend className={labelCls}>Bild</legend>
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  <label className="bg-paper text-muted flex aspect-square cursor-pointer items-center justify-center rounded-md text-[0.8125rem] has-[:checked]:shadow-[inset_0_0_0_2px_var(--color-gold)]">
                    <input type="radio" name="cover" value="" defaultChecked={!post?.cover} className="sr-only" />
                    Kein Bild
                  </label>
                  {PHOTO_LIBRARY.map((p) => (
                    <label
                      key={p.src}
                      className="relative aspect-square cursor-pointer overflow-hidden rounded-md has-[:checked]:shadow-[0_0_0_3px_var(--color-gold)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--color-gold-deep)]"
                    >
                      <input
                        type="radio"
                        name="cover"
                        value={p.src}
                        defaultChecked={post?.cover === p.src}
                        className="sr-only"
                      />
                      <Image src={p.src} alt={p.label} fill sizes="120px" className="object-cover" />
                    </label>
                  ))}
                </div>
              </fieldset>

              <details className="text-[0.875rem]">
                <summary className="text-muted cursor-pointer">Adresse anpassen</summary>
                <label className={`${labelCls} mt-3`}>
                  Slug (leer = aus dem Titel)
                  <input
                    name="slug"
                    maxLength={80}
                    defaultValue={post?.slug}
                    pattern="[a-z0-9-]*"
                    className={inputCls}
                  />
                </label>
              </details>

              <div className="bg-paper sticky bottom-3 flex flex-wrap items-center gap-4 rounded-lg p-4 shadow-[0_12px_40px_-20px_rgba(42,34,28,0.35)]">
                <label className="flex cursor-pointer items-center gap-2.5 text-[0.9375rem] select-none">
                  <input
                    type="checkbox"
                    name="published"
                    defaultChecked={post?.published ?? false}
                    className="size-5 accent-[var(--color-gold-deep)]"
                  />
                  Veröffentlichen
                </label>
                <span className="flex-1" />
                {post?.published && (
                  <Link
                    href={`/aktuelles/${post.slug}`}
                    target="_blank"
                    className="text-muted hover:text-ink text-[0.875rem] underline underline-offset-4"
                  >
                    Ansehen ↗
                  </Link>
                )}
                <Submit className="btn btn-primary btn-sm" pendingLabel="Speichert …">
                  Speichern
                </Submit>
              </div>
            </AdminForm>

            {post && (
              <AdminForm action={deletePostAction} confirm="Beitrag endgültig löschen?" className="mt-10">
                <input type="hidden" name="id" value={post.id} />
                <Submit className="text-[0.875rem] text-[#a3392c] underline underline-offset-4">Beitrag löschen</Submit>
              </AdminForm>
            )}
          </div>
        );
      }}
    </AdminGate>
  );
}

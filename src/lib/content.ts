import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createAdminClient } from "./supabase/admin";
import { applyOverrides, getService, type ServiceGroup, type ServiceOverride } from "./services";

/**
 * Inhalte aus der Verwaltung (Leistungen, Aktuelles, Hinweis). Gecacht, bis die Verwaltung etwas ändert
 * (updateTag(CONTENT_TAG) in den Admin-Aktionen). Ohne Datenbank: Standardwerte aus dem Code.
 */
export const CONTENT_TAG = "content";

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string;
  cover: string | null;
  published_at: string | null;
};

export type Settings = { announcement: string | null; announcement_active: boolean };

async function getOverrides(): Promise<ServiceOverride[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("hours");
  const db = createAdminClient();
  if (!db) return [];
  const { data, error } = await db
    .from("service_overrides")
    .select("service_id, price_from, duration_min, bookable, hidden");
  if (error) {
    console.error("[content] overrides", error.message);
    return [];
  }
  return data as ServiceOverride[];
}

export async function getServiceGroups(): Promise<ServiceGroup[]> {
  return applyOverrides(await getOverrides());
}

/** Leistung mit aktuellem Preis/Dauer (für Buchung und Verfügbarkeit auf dem Server). */
export async function getResolvedService(id: string) {
  const groups = await getServiceGroups();
  return getService(
    id,
    groups.flatMap((g) => g.services),
  );
}

export async function getSettings(): Promise<Settings> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("hours");
  const db = createAdminClient();
  if (!db) return { announcement: null, announcement_active: false };
  const { data } = await db.from("site_settings").select("announcement, announcement_active").eq("id", 1).maybeSingle();
  return (data as Settings | null) ?? { announcement: null, announcement_active: false };
}

const POST_FIELDS = "id, slug, title, excerpt, body, cover, published_at";

export async function getPosts(limit = 20): Promise<Post[]> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("hours");
  const db = createAdminClient();
  if (!db) return [];
  const { data, error } = await db
    .from("posts")
    .select(POST_FIELDS)
    .eq("published", true)
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("[content] posts", error.message);
    return [];
  }
  return data as Post[];
}

export async function getPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("hours");
  const db = createAdminClient();
  if (!db || !/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const { data } = await db.from("posts").select(POST_FIELDS).eq("slug", slug).eq("published", true).maybeSingle();
  return (data as Post | null) ?? null;
}

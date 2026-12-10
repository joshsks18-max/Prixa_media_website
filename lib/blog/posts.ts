import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { supabasePublic } from "@/lib/supabase/public";

export type PostSummary = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover_image_url: string | null;
  cover_image_alt: string;
  featured: boolean;
  published_at: string;
  updated_at: string;
  category: { slug: string; name: string } | null;
  minutes: number;
};

export type Post = PostSummary & { content_md: string; seo_title: string | null; seo_description: string | null };

const summaryCols =
  "id, slug, title, excerpt, cover_image_url, cover_image_alt, featured, published_at, updated_at, content_md, category:blog_categories(slug, name)";

type Row = Omit<Post, "category" | "minutes" | "seo_title" | "seo_description"> & {
  category: { slug: string; name: string } | { slug: string; name: string }[] | null;
  seo_title?: string | null;
  seo_description?: string | null;
};

function toPost(r: Row): Post {
  const words = (r.content_md ?? "").split(/\s+/).filter(Boolean).length;
  return {
    ...r,
    category: Array.isArray(r.category) ? (r.category[0] ?? null) : r.category,
    minutes: Math.max(1, Math.round(words / 220)),
    seo_title: r.seo_title ?? null,
    seo_description: r.seo_description ?? null,
  };
}

/** Published posts, newest first. RLS only exposes published posts whose publish date has passed. */
export async function getPublishedPosts(): Promise<PostSummary[]> {
  "use cache";
  cacheTag("blog");
  cacheLife("hours");
  const db = supabasePublic();
  if (!db) return [];
  const { data, error } = await db
    .from("blog_posts")
    .select(summaryCols)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(500);
  if (error || !data) return [];
  return (data as unknown as Row[]).map((r) => {
    const { content_md: _omit, ...rest } = toPost(r);
    void _omit;
    return rest;
  });
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  "use cache";
  cacheTag("blog", `blog:${slug}`);
  cacheLife("hours");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null;
  const db = supabasePublic();
  if (!db) return null;
  const { data } = await db
    .from("blog_posts")
    .select(`${summaryCols}, seo_title, seo_description`)
    .eq("slug", slug)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .maybeSingle();
  return data ? toPost(data as unknown as Row) : null;
}

export async function getCategories(): Promise<{ slug: string; name: string }[]> {
  "use cache";
  cacheTag("blog");
  cacheLife("days");
  const db = supabasePublic();
  if (!db) return [];
  const { data } = await db.from("blog_categories").select("slug, name").order("name");
  return (data as { slug: string; name: string }[] | null) ?? [];
}

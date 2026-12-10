"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { audit } from "./audit";
import { slugify } from "@/lib/blog/slug";
import type { ActionResult } from "./lead-actions";

const uuid = z.uuid();

export async function createPost() {
  const admin = await requireAdmin();
  const slug = `untitled-${randomUUID().slice(0, 8)}`;
  const { data, error } = await admin.supabase
    .from("blog_posts")
    .insert({ title: "Untitled article", slug, status: "draft", author_id: admin.user.id })
    .select("id")
    .single();
  if (error || !data) throw new Error("Could not create a draft.");
  await audit(admin, "post.create", "blog_post", data.id);
  redirect(`/admin/blog/${data.id}`);
}

const postSchema = z.object({
  id: uuid,
  intent: z.enum(["save", "publish", "unpublish"]),
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(160),
  slug: z
    .string()
    .trim()
    .max(120)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only."),
  excerpt: z.string().trim().max(400),
  content_md: z.string().max(100_000),
  category_id: z.union([uuid, z.literal("")]),
  cover_image_url: z.union([z.url().startsWith("https://"), z.literal("")]),
  cover_image_alt: z.string().trim().max(200),
  seo_title: z.string().trim().max(70),
  seo_description: z.string().trim().max(170),
  featured: z.boolean(),
  published_at: z.string().max(40),
});

export type PostActionResult = ActionResult & { fieldErrors?: Record<string, string> };

export async function savePost(_prev: PostActionResult | undefined, formData: FormData): Promise<PostActionResult> {
  const admin = await requireAdmin();
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const p = postSchema.safeParse({ ...raw, featured: raw.featured === "on", slug: raw.slug || slugify(raw.title ?? "") });
  if (!p.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of p.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, error: "Check the highlighted fields.", fieldErrors };
  }
  const d = p.data;
  if (d.intent === "publish") {
    if (!d.excerpt) return { ok: false, error: "Add an excerpt before publishing.", fieldErrors: { excerpt: "Required to publish." } };
    if (d.content_md.trim().length < 50) return { ok: false, error: "Write the article before publishing.", fieldErrors: { content_md: "Too short to publish." } };
    if (d.cover_image_url && !d.cover_image_alt) return { ok: false, error: "Describe the cover image for screen readers.", fieldErrors: { cover_image_alt: "Required with a cover image." } };
  }

  let publishedAt: string | null = null;
  if (d.published_at) {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(d.published_at);
    if (m) publishedAt = new Date(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!) - 330 * 60_000).toISOString();
  }

  const { data: existing } = await admin.supabase.from("blog_posts").select("status, published_at, slug").eq("id", d.id).maybeSingle();
  if (!existing) return { ok: false, error: "Article not found." };

  const status = d.intent === "publish" ? "published" : d.intent === "unpublish" ? "draft" : existing.status;
  if (status === "published" && !publishedAt) publishedAt = existing.published_at ?? new Date().toISOString();

  const { error } = await admin.supabase
    .from("blog_posts")
    .update({
      title: d.title,
      slug: d.slug,
      excerpt: d.excerpt,
      content_md: d.content_md,
      category_id: d.category_id || null,
      cover_image_url: d.cover_image_url || null,
      cover_image_alt: d.cover_image_alt,
      seo_title: d.seo_title || null,
      seo_description: d.seo_description || null,
      featured: d.featured,
      status,
      published_at: publishedAt,
    })
    .eq("id", d.id);
  if (error) {
    if (error.code === "23505") return { ok: false, error: "Another article already uses this slug.", fieldErrors: { slug: "Already in use." } };
    return { ok: false, error: "Could not save the article." };
  }
  if (d.intent !== "save" || existing.status === "published") {
    updateTag("blog");
    updateTag(`blog:${existing.slug}`);
    if (existing.slug !== d.slug) updateTag(`blog:${d.slug}`);
  }
  if (d.intent !== "save") await audit(admin, `post.${d.intent}`, "blog_post", d.id, { slug: d.slug });
  refresh();
  const message =
    d.intent === "publish"
      ? publishedAt && new Date(publishedAt) > new Date()
        ? "Scheduled. It will appear on the site at the publish date."
        : "Published."
      : d.intent === "unpublish"
        ? "Moved back to drafts."
        : "Saved.";
  return { ok: true, message };
}

export async function deletePost(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid article." };
  const { data } = await admin.supabase.from("blog_posts").select("slug, status").eq("id", id).maybeSingle();
  await admin.supabase.from("blog_posts").delete().eq("id", id);
  if (data?.status === "published") {
    updateTag("blog");
    updateTag(`blog:${data.slug}`);
  }
  await audit(admin, "post.delete", "blog_post", id, { slug: data?.slug });
  redirect("/admin/blog");
}

const MAX_IMAGE = 2 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

/** Checks the real file signature, not just the declared type. */
function sniff(buf: Uint8Array): string | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  if (String.fromCharCode(...buf.slice(0, 4)) === "RIFF" && String.fromCharCode(...buf.slice(8, 12)) === "WEBP") return "image/webp";
  if (String.fromCharCode(...buf.slice(4, 12)).startsWith("ftypavi")) return "image/avif";
  return null;
}

export async function uploadCover(formData: FormData): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const admin = await requireAdmin();
  const file = formData.get("file");
  const postId = String(formData.get("postId") ?? "");
  if (!(file instanceof File) || !uuid.safeParse(postId).success) return { ok: false, error: "Choose an image." };
  if (file.size > MAX_IMAGE) return { ok: false, error: "Images must be 2 MB or smaller." };
  const buf = new Uint8Array(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type || !TYPES[type]) return { ok: false, error: "Use a JPG, PNG, WebP or AVIF image." };
  const path = `${postId}/${randomUUID()}.${TYPES[type]}`;
  const { error } = await admin.supabase.storage.from("blog-images").upload(path, buf, { contentType: type, upsert: false, cacheControl: "31536000" });
  if (error) return { ok: false, error: "Upload failed. Check the blog-images storage bucket exists (see docs/DEPLOYMENT.md)." };
  const { data } = admin.supabase.storage.from("blog-images").getPublicUrl(path);
  return { ok: true, url: data.publicUrl };
}

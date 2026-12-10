"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import { marked } from "marked";
import { savePost, deletePost, uploadCover, type PostActionResult } from "@/lib/admin/blog-actions";
import { slugify } from "@/lib/blog/slug";
import { Button } from "@/components/ui/Button";
import { FormMessage, inputCls, labelCls } from "./ui";

export type EditablePost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content_md: string;
  category_id: string;
  cover_image_url: string;
  cover_image_alt: string;
  seo_title: string;
  seo_description: string;
  featured: boolean;
  status: "draft" | "published";
  published_at: string;
};

export function PostEditor({ post, categories }: { post: EditablePost; categories: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<PostActionResult | undefined, FormData>(savePost, undefined);
  const [title, setTitle] = useState(post.title);
  const [slug, setSlug] = useState(post.slug);
  const [slugTouched, setSlugTouched] = useState(!post.slug.startsWith("untitled-"));
  const [content, setContent] = useState(post.content_md);
  const [cover, setCover] = useState(post.cover_image_url);
  const [seoTitle, setSeoTitle] = useState(post.seo_title);
  const [seoDesc, setSeoDesc] = useState(post.seo_description);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [uploading, startUpload] = useTransition();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fe = state && !state.ok ? (state.fieldErrors ?? {}) : {};

  // Preview only: the public page renders through the server-side sanitiser. Raw HTML is stripped here too.
  const preview = useMemo(() => (tab === "preview" ? (marked.parse(content.replace(/</g, "&lt;"), { async: false }) as string) : ""), [tab, content]);

  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_22rem]">
      <input type="hidden" name="id" value={post.id} />
      <div className="space-y-5">
        <div>
          <label htmlFor="title" className={labelCls}>
            Title
          </label>
          <input
            id="title"
            name="title"
            value={title}
            maxLength={160}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            className={`${inputCls} h-12 font-display text-xl font-bold`}
            aria-invalid={Boolean(fe.title)}
            aria-describedby={fe.title ? "title-err" : undefined}
          />
          {fe.title ? <p id="title-err" className="mt-1 text-sm text-danger">{fe.title}</p> : null}
        </div>
        <div>
          <label htmlFor="excerpt" className={labelCls}>
            Excerpt <span className="font-normal text-ink-2">(shown on cards and search results)</span>
          </label>
          <textarea id="excerpt" name="excerpt" defaultValue={post.excerpt} maxLength={400} rows={2} className={inputCls} aria-invalid={Boolean(fe.excerpt)} />
          {fe.excerpt ? <p className="mt-1 text-sm text-danger">{fe.excerpt}</p> : null}
        </div>
        <div>
          <div className="flex items-end justify-between">
            <label htmlFor="content_md" className={labelCls}>
              Article <span className="font-normal text-ink-2">(Markdown: ## heading, **bold**, - list, [link](https://…))</span>
            </label>
            <div role="tablist" aria-label="Editor mode" className="flex gap-1 text-sm">
              {(["write", "preview"] as const).map((t) => (
                <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-full px-3 py-1 capitalize ${tab === t ? "bg-accent-bg font-semibold text-primary" : "text-ink-2"}`}>
                  {t}
                </button>
              ))}
            </div>
          </div>
          <textarea
            id="content_md"
            name="content_md"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={24}
            maxLength={100_000}
            className={`${inputCls} font-mono text-sm leading-relaxed ${tab === "preview" ? "hidden" : ""}`}
            aria-invalid={Boolean(fe.content_md)}
          />
          {tab === "preview" ? <div className="prose-prixa mt-1.5 min-h-96 rounded-[var(--radius-sm)] border border-line bg-surface p-6" dangerouslySetInnerHTML={{ __html: preview }} /> : null}
          <p className="mt-1 text-xs text-ink-2">{content.trim().split(/\s+/).filter(Boolean).length} words</p>
          {fe.content_md ? <p className="text-sm text-danger">{fe.content_md}</p> : null}
        </div>
      </div>

      <aside className="space-y-5">
        <div className="space-y-3 rounded-[var(--radius-md)] border border-line bg-surface p-5">
          <p className="text-sm">
            Status: <strong>{post.status === "published" ? "✓ Published" : "✎ Draft"}</strong>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" name="intent" value="save" size="sm" variant="secondary" loading={pending}>
              Save
            </Button>
            {post.status === "draft" ? (
              <Button type="submit" name="intent" value="publish" size="sm" loading={pending}>
                Publish
              </Button>
            ) : (
              <Button type="submit" name="intent" value="unpublish" size="sm" variant="ghost" loading={pending}>
                Unpublish
              </Button>
            )}
          </div>
          <FormMessage state={state} />
          {post.status === "published" ? (
            <a href={`/insights/${post.slug}`} target="_blank" rel="noopener" className="block text-sm font-semibold text-primary underline">
              View on site
            </a>
          ) : null}
        </div>

        <div className="space-y-4 rounded-[var(--radius-md)] border border-line bg-surface p-5">
          <div>
            <label htmlFor="slug" className={labelCls}>
              URL slug
            </label>
            <input
              id="slug"
              name="slug"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(slugify(e.target.value));
              }}
              className={`${inputCls} h-10`}
              aria-invalid={Boolean(fe.slug)}
            />
            <p className="mt-1 text-xs text-ink-2">/insights/{slug || "…"}</p>
            {fe.slug ? <p className="text-sm text-danger">{fe.slug}</p> : null}
          </div>
          <div>
            <label htmlFor="category_id" className={labelCls}>
              Category
            </label>
            <select id="category_id" name="category_id" defaultValue={post.category_id} className={`${inputCls} h-10`}>
              <option value="">No category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="published_at" className={labelCls}>
              Publish date (IST)
            </label>
            <input id="published_at" name="published_at" type="datetime-local" defaultValue={post.published_at} className={`${inputCls} h-10`} />
            <p className="mt-1 text-xs text-ink-2">Leave empty to publish now. A future date schedules the article.</p>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="featured" defaultChecked={post.featured} className="size-4 accent-[var(--primary)]" />
            Feature at the top of Insights
          </label>
        </div>

        <div className="space-y-3 rounded-[var(--radius-md)] border border-line bg-surface p-5">
          <p className={labelCls}>Cover image</p>
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="aspect-[16/9] w-full rounded-[var(--radius-sm)] object-cover" />
          ) : (
            <p className="text-sm text-ink-2">No cover image.</p>
          )}
          <input type="hidden" name="cover_image_url" value={cover} />
          <label className="block">
            <span className="sr-only">Upload cover image</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setUploadError(null);
                const fd = new FormData();
                fd.set("file", file);
                fd.set("postId", post.id);
                startUpload(async () => {
                  const res = await uploadCover(fd);
                  if (res.ok) setCover(res.url);
                  else setUploadError(res.error);
                });
              }}
              className="block w-full text-sm file:mr-3 file:rounded-full file:border file:border-line file:bg-bg-2 file:px-3 file:py-1.5 file:text-sm"
            />
          </label>
          <p className="text-xs text-ink-2">{uploading ? "Uploading…" : "JPG, PNG, WebP or AVIF, up to 2 MB. 1600 × 900 works best."}</p>
          {uploadError ? <p role="alert" className="text-sm text-danger">{uploadError}</p> : null}
          {cover ? (
            <button type="button" onClick={() => setCover("")} className="text-sm text-ink-2 underline">
              Remove cover
            </button>
          ) : null}
          <div>
            <label htmlFor="cover_image_alt" className={labelCls}>
              Image description (alt text)
            </label>
            <input id="cover_image_alt" name="cover_image_alt" defaultValue={post.cover_image_alt} maxLength={200} className={`${inputCls} h-10`} aria-invalid={Boolean(fe.cover_image_alt)} />
            {fe.cover_image_alt ? <p className="text-sm text-danger">{fe.cover_image_alt}</p> : null}
          </div>
        </div>

        <div className="space-y-4 rounded-[var(--radius-md)] border border-line bg-surface p-5">
          <p className={labelCls}>Search engine listing</p>
          <div>
            <label htmlFor="seo_title" className="text-sm">
              SEO title <span className="text-ink-2">({seoTitle.length}/70)</span>
            </label>
            <input id="seo_title" name="seo_title" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} maxLength={70} placeholder={title} className={`${inputCls} h-10`} />
          </div>
          <div>
            <label htmlFor="seo_description" className="text-sm">
              SEO description <span className="text-ink-2">({seoDesc.length}/170)</span>
            </label>
            <textarea id="seo_description" name="seo_description" value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} maxLength={170} rows={3} className={inputCls} />
          </div>
          <div className="rounded-[var(--radius-sm)] bg-bg-2 p-3 text-sm">
            <p className="truncate font-semibold text-primary">{seoTitle || title}</p>
            <p className="truncate text-xs text-success">prixamedia.digital/insights/{slug}</p>
            <p className="line-clamp-2 text-xs text-ink-2">{seoDesc || "Add a description, or the excerpt will be used."}</p>
          </div>
        </div>

        {confirmDelete ? (
          <div className="space-y-3 rounded-[var(--radius-md)] border border-danger/40 bg-surface p-4 text-sm">
            <p>Delete this article permanently? This cannot be undone.</p>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="danger" loading={deleting} onClick={() => startDelete(async () => void (await deletePost(post.id)))}>
                Yes, delete
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button type="button" size="sm" variant="danger" icon="trash" iconPosition="start" onClick={() => setConfirmDelete(true)}>
            Delete article
          </Button>
        )}
      </aside>
    </form>
  );
}

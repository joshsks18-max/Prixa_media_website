"use client";

import { useMemo, useState } from "react";
import type { PostSummary } from "@/lib/blog/posts";
import { PostCard } from "./PostCard";
import { Icon } from "@/components/ui/Icon";
import { ButtonLink } from "@/components/ui/Button";

const PAGE_SIZE = 9;

export function InsightsBrowser({ posts, categories }: { posts: PostSummary[]; categories: { slug: string; name: string }[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const featured = posts.find((p) => p.featured) ?? null;
  const usedCategories = categories.filter((c) => posts.some((p) => p.category?.slug === c.slug));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      if (category && p.category?.slug !== category) return false;
      if (!q) return true;
      return `${p.title} ${p.excerpt} ${p.category?.name ?? ""}`.toLowerCase().includes(q);
    });
  }, [posts, query, category]);

  const filtering = query.trim() !== "" || category !== null;
  const list = filtering || !featured ? filtered : filtered.filter((p) => p.id !== featured.id);
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = list.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  if (posts.length === 0) {
    return (
      <div className="rounded-[var(--radius-md)] border border-dashed border-line-strong bg-bg-2 px-6 py-14 text-center">
        <h2 className="text-h3">Articles are on the way</h2>
        <p className="mx-auto mt-3 max-w-xl text-ink-2">
          We are preparing practical guides on branding, marketing, websites and automation. In the meantime, ask us anything in a free 15-minute consultation.
        </p>
        <div className="mt-7 flex justify-center">
          <ButtonLink href="/enquiry" icon="arrow-right">
            Book a Free Consultation
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {featured && !filtering ? (
        <section aria-labelledby="featured-heading">
          <h2 id="featured-heading" className="text-eyebrow mb-4">
            Featured
          </h2>
          <PostCard post={featured} />
        </section>
      ) : null}

      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
          {[{ slug: null as string | null, name: "All" }, ...usedCategories].map((c) => (
            <button
              key={c.slug ?? "all"}
              type="button"
              aria-pressed={category === c.slug}
              onClick={() => {
                setCategory(c.slug);
                setPage(1);
              }}
              className={`h-10 rounded-full border px-4 text-sm font-medium transition-colors ${
                category === c.slug ? "border-primary bg-primary text-on-primary" : "border-line bg-surface text-ink hover:border-line-strong"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
        <label className="relative block md:w-80">
          <span className="sr-only">Search articles</span>
          <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-2" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search articles"
            className="h-11 w-full rounded-[var(--radius-sm)] border border-line-strong bg-surface pl-10 pr-3 text-ink placeholder:text-ink-2"
          />
        </label>
      </div>

      <p className="sr-only" aria-live="polite">
        {list.length} {list.length === 1 ? "article" : "articles"} found
      </p>

      {visible.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-line bg-bg-2 px-6 py-10 text-center">
          <p className="font-semibold">No articles match your search.</p>
          <button
            type="button"
            className="mt-3 text-sm font-semibold text-primary underline"
            onClick={() => {
              setQuery("");
              setCategory(null);
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((p) => (
            <li key={p.id}>
              <PostCard post={p} />
            </li>
          ))}
        </ul>
      )}

      {pages > 1 ? (
        <nav aria-label="Article pages" className="flex items-center justify-center gap-2">
          <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)} className="h-10 rounded-full border border-line px-4 text-sm disabled:opacity-40">
            Previous
          </button>
          <span className="px-3 text-sm text-ink-2">
            Page {current} of {pages}
          </span>
          <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)} className="h-10 rounded-full border border-line px-4 text-sm disabled:opacity-40">
            Next
          </button>
        </nav>
      ) : null}
    </div>
  );
}

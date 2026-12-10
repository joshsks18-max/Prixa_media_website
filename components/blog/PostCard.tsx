import Link from "next/link";
import Image from "next/image";
import type { PostSummary } from "@/lib/blog/posts";
import { formatPostDate } from "@/lib/blog/format";

export function PostMeta({ post }: { post: Pick<PostSummary, "published_at" | "minutes" | "category"> }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-2">
      {post.category ? <span className="font-medium text-primary">{post.category.name}</span> : null}
      <time dateTime={post.published_at}>{formatPostDate(post.published_at)}</time>
      <span>{post.minutes} min read</span>
    </p>
  );
}

export function PostCard({ post, headingLevel = 3 }: { post: PostSummary; headingLevel?: 2 | 3 }) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-md)] border border-line bg-surface transition-colors hover:border-line-strong">
      {post.cover_image_url ? (
        <div className="relative aspect-[16/9] bg-bg-2">
          <Image src={post.cover_image_url} alt={post.cover_image_alt} fill sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover" />
        </div>
      ) : (
        <div aria-hidden className="signal-rule h-1.5 w-full" />
      )}
      <div className="flex flex-1 flex-col gap-3 p-6">
        <PostMeta post={post} />
        <H className="text-h3">
          <Link href={`/insights/${post.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {post.title}
          </Link>
        </H>
        <p className="text-ink-2">{post.excerpt}</p>
        <span className="mt-auto pt-2 text-sm font-semibold text-primary group-hover:underline">Read article</span>
      </div>
    </article>
  );
}

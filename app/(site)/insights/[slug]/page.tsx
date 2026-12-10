import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { brand } from "@/config/brand";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { ConsultationBand } from "@/components/sections/ConsultationBand";
import { PostCard, PostMeta } from "@/components/blog/PostCard";
import { getPostBySlug, getPublishedPosts } from "@/lib/blog/posts";
import { renderMarkdown } from "@/lib/blog/markdown";
import { JsonLd, articleJsonLd } from "@/lib/seo/jsonld";

const PLACEHOLDER = "__none__";

export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  // Cache Components needs at least one param at build time; the placeholder resolves to a 404.
  return posts.length ? posts.slice(0, 50).map((p) => ({ slug: p.slug })) : [{ slug: PLACEHOLDER }];
}

export async function generateMetadata({ params }: PageProps<"/insights/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return { title: "Article not found", robots: { index: false } };
  const title = post.seo_title || post.title;
  const description = post.seo_description || post.excerpt;
  return {
    title,
    description,
    alternates: { canonical: `/insights/${post.slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      url: `${brand.siteUrl}/insights/${post.slug}`,
      publishedTime: post.published_at,
      modifiedTime: post.updated_at,
      ...(post.cover_image_url ? { images: [{ url: post.cover_image_url, alt: post.cover_image_alt }] } : {}),
    },
  };
}

export default async function ArticlePage({ params }: PageProps<"/insights/[slug]">) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();
  const html = renderMarkdown(post.content_md, new URL(brand.siteUrl).host);
  const related = (await getPublishedPosts())
    .filter((p) => p.id !== post.id && p.category?.slug === post.category?.slug)
    .slice(0, 3);

  return (
    <>
      <JsonLd
        data={articleJsonLd({
          title: post.title,
          description: post.seo_description || post.excerpt,
          slug: post.slug,
          image: post.cover_image_url,
          publishedAt: post.published_at,
          updatedAt: post.updated_at,
        })}
      />
      <article aria-labelledby="article-title">
        <header className="border-b border-line bg-[linear-gradient(180deg,var(--bg)_0%,var(--bg-2)_100%)]">
          <div className="container-x py-12 md:py-16">
            <div className="mx-auto max-w-3xl">
              <Breadcrumbs
                items={[
                  { name: "Insights", path: "/insights" },
                  { name: post.title, path: `/insights/${post.slug}` },
                ]}
              />
              <h1 id="article-title" className="text-display mt-6">
                {post.title}
              </h1>
              <p className="text-lead mt-5">{post.excerpt}</p>
              <div className="mt-6">
                <PostMeta post={post} />
              </div>
            </div>
          </div>
        </header>
        {post.cover_image_url ? (
          <div className="container-x pt-10">
            <div className="relative mx-auto aspect-[16/9] max-w-4xl overflow-hidden rounded-[var(--radius-md)] bg-bg-2">
              <Image src={post.cover_image_url} alt={post.cover_image_alt} fill priority sizes="(min-width: 1024px) 896px, 100vw" className="object-cover" />
            </div>
          </div>
        ) : null}
        <div className="container-x section-y">
          <div className="prose-prixa mx-auto max-w-3xl" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </article>

      {related.length ? (
        <section aria-labelledby="related-heading" className="border-t border-line bg-bg-2 section-y">
          <div className="container-x">
            <h2 id="related-heading" className="text-h2">
              Related articles
            </h2>
            <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <li key={p.id}>
                  <PostCard post={p} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
      <ConsultationBand />
    </>
  );
}

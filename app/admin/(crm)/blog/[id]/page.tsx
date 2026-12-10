import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { PostEditor, type EditablePost } from "@/components/admin/PostEditor";
import { toIstLocalInput } from "@/components/admin/ui";
import { Icon } from "@/components/ui/Icon";

export const metadata = { title: "Edit article" };

export default function EditPostPage({ params }: PageProps<"/admin/blog/[id]">) {
  return (
    <Suspense fallback={<p className="text-ink-2">Loading article…</p>}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: { params: PageProps<"/admin/blog/[id]">["params"] }) {
  const { supabase } = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [{ data: post }, { data: categories }] = await Promise.all([
    supabase.from("blog_posts").select("*").eq("id", id).maybeSingle(),
    supabase.from("blog_categories").select("id, name").order("name"),
  ]);
  if (!post) notFound();
  const editable: EditablePost = {
    id: post.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    content_md: post.content_md,
    category_id: post.category_id ?? "",
    cover_image_url: post.cover_image_url ?? "",
    cover_image_alt: post.cover_image_alt,
    seo_title: post.seo_title ?? "",
    seo_description: post.seo_description ?? "",
    featured: post.featured,
    status: post.status,
    published_at: toIstLocalInput(post.published_at),
  };
  return (
    <>
      <p className="mb-3 text-sm">
        <Link href="/admin/blog" className="inline-flex items-center gap-1 text-ink-2 hover:text-primary">
          <Icon name="arrow-left" size={16} /> All articles
        </Link>
      </p>
      <h1 className="sr-only">Edit article: {post.title}</h1>
      <PostEditor post={editable} categories={categories ?? []} />
    </>
  );
}

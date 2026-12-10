import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createPost } from "@/lib/admin/blog-actions";
import { EmptyState, PageTitle, formatIst } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";

export const metadata = { title: "Blog" };

export default function BlogAdminPage() {
  return (
    <>
      <PageTitle
        title="Blog"
        description="Drafts are private. Published articles appear on the Insights page at their publish date."
        actions={
          <form action={createPost}>
            <Button type="submit" size="sm" icon="plus" iconPosition="start">
              New article
            </Button>
          </form>
        }
      />
      <Suspense fallback={<p className="text-ink-2">Loading articles…</p>}>
        <Posts />
      </Suspense>
    </>
  );
}

async function Posts() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("blog_posts")
    .select("id, title, slug, status, featured, published_at, updated_at, category:blog_categories(name)")
    .order("updated_at", { ascending: false });
  if (!data?.length) return <EmptyState title="No articles yet">Create your first article with the New article button.</EmptyState>;
  const now = new Date();
  return (
    <div className="overflow-x-auto rounded-[var(--radius-md)] border border-line bg-surface">
      <table className="w-full min-w-[44rem] text-left text-sm">
        <caption className="sr-only">Articles</caption>
        <thead className="border-b border-line bg-bg-2 text-xs uppercase tracking-wide text-ink-2">
          <tr>
            <th scope="col" className="px-4 py-3">Title</th>
            <th scope="col" className="px-4 py-3">Category</th>
            <th scope="col" className="px-4 py-3">Status</th>
            <th scope="col" className="px-4 py-3">Updated</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {data.map((p) => {
            const cat = (Array.isArray(p.category) ? p.category[0] : p.category) as { name: string } | null;
            const scheduled = p.status === "published" && p.published_at && new Date(p.published_at) > now;
            return (
              <tr key={p.id}>
                <td className="px-4 py-3">
                  <Link href={`/admin/blog/${p.id}`} className="font-semibold hover:text-primary">
                    {p.title}
                  </Link>
                  {p.featured ? <span className="ml-2 text-xs text-ink-2">★ Featured</span> : null}
                  <div className="text-xs text-ink-2">/insights/{p.slug}</div>
                </td>
                <td className="px-4 py-3 text-ink-2">{cat?.name ?? "—"}</td>
                <td className="px-4 py-3">
                  {p.status === "draft" ? "✎ Draft" : scheduled ? `◷ Scheduled for ${formatIst(p.published_at)}` : `✓ Published ${formatIst(p.published_at, false)}`}
                </td>
                <td className="px-4 py-3 text-ink-2">{formatIst(p.updated_at)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

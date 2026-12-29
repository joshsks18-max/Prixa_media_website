import type { Metadata } from "next";
import { PageHero } from "@/components/sections/PageHero";
import { ConsultationBand } from "@/components/sections/ConsultationBand";
import { InsightsBrowser } from "@/components/blog/InsightsBrowser";
import { getCategories, getPublishedPosts } from "@/lib/blog/posts";

/** Rendered on each request so newly published articles appear straight away on every host. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Insights: Growth Ideas for Tamil Nadu Businesses",
  description:
    "Practical articles from Prixa Media on personal branding, digital marketing, websites and business automation for growing businesses in Tamil Nadu.",
  alternates: { canonical: "/insights" },
};

export default async function InsightsPage() {
  const [posts, categories] = await Promise.all([getPublishedPosts(), getCategories()]);
  return (
    <>
      <PageHero
        tone="band"
        crumbs={[{ name: "Insights", path: "/insights" }]}
        title="Insights"
        lead={<p>Clear, practical ideas on branding, marketing, websites and automation, written for business owners who want to grow.</p>}
      />
      <section aria-label="Articles" className="section-y">
        <div className="container-x">
          <InsightsBrowser posts={posts} categories={categories} />
        </div>
      </section>
      <ConsultationBand />
    </>
  );
}

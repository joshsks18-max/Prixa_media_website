import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { services } from "@/config/services";
import { getPublishedPosts } from "@/lib/blog/posts";

/** Rendered on each request so newly published articles appear straight away on every host. */
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = brand.siteUrl;
  const staticPaths: { path: string; priority: number; freq: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
    { path: "/", priority: 1, freq: "weekly" },
    { path: "/services", priority: 0.9, freq: "monthly" },
    ...services.map((s) => ({ path: s.href, priority: 0.9, freq: "monthly" as const })),
    { path: "/about", priority: 0.7, freq: "monthly" },
    { path: "/enquiry", priority: 0.8, freq: "yearly" },
    { path: "/insights", priority: 0.7, freq: "weekly" },
    { path: "/privacy-policy", priority: 0.2, freq: "yearly" },
    { path: "/terms", priority: 0.2, freq: "yearly" },
  ];
  const posts = await getPublishedPosts();
  return [
    ...staticPaths.map((p) => ({ url: `${base}${p.path === "/" ? "" : p.path}`, changeFrequency: p.freq, priority: p.priority })),
    ...posts.map((p) => ({ url: `${base}/insights/${p.slug}`, lastModified: p.updated_at, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}

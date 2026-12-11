import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

/**
 * Cloudflare (OpenNext) settings. Prerendered pages are served from files made at build time (read-only cache),
 * so no paid or extra storage is needed. Cache interception answers those pages before Next.js loads, which keeps
 * each request well inside the Free plan's 10 ms CPU limit.
 */
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});

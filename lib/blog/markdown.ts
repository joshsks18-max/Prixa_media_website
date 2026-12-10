import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

/**
 * Renders owner-written Markdown to safe HTML. Raw HTML in the source is escaped by sanitize-html's allow-list,
 * links get rel="noopener" (and nofollow for external ones), and images must be https.
 */
export function renderMarkdown(md: string, siteHost = "prixamedia.digital"): string {
  const raw = marked.parse(md, { async: false, gfm: true, breaks: false }) as string;
  return sanitizeHtml(raw, {
    allowedTags: [
      "h2", "h3", "h4", "p", "a", "ul", "ol", "li", "strong", "em", "blockquote", "code", "pre", "hr", "br",
      "table", "thead", "tbody", "tr", "th", "td", "img", "figure", "figcaption", "del",
    ],
    allowedAttributes: { a: ["href", "title", "rel", "target"], img: ["src", "alt", "title", "width", "height", "loading"], th: ["align"], td: ["align"] },
    allowedSchemes: ["https", "http", "mailto", "tel"],
    allowedSchemesByTag: { img: ["https"] },
    transformTags: {
      // Demote stray H1s: the page title is the only H1.
      h1: "h2",
      a: (tagName, attribs) => {
        const href = attribs.href ?? "";
        let external = false;
        try {
          const u = new URL(href, `https://${siteHost}`);
          external = /^https?:$/.test(u.protocol) && u.host !== siteHost;
        } catch {
          // relative link
        }
        return {
          tagName,
          attribs: external ? { ...attribs, rel: "noopener noreferrer nofollow", target: "_blank" } : { href, ...(attribs.title ? { title: attribs.title } : {}) },
        };
      },
      img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy" } }),
    },
  });
}

/** Approximate reading time at 220 words per minute. */
export function readingMinutes(md: string): number {
  const words = md.replace(/[#>*_`[\]()-]/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

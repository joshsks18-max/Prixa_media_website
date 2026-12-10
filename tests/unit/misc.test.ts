import { describe, expect, it } from "vitest";
import { renderMarkdown, readingMinutes } from "@/lib/blog/markdown";
import { slugify } from "@/lib/blog/slug";
import { sanitizeParams } from "@/lib/analytics/events";
import { memoryRateLimit, __resetMemoryRateLimit } from "@/lib/security/rate-limit";
import { safeSearchTerm, parseLeadFilters } from "@/lib/crm/filters";
import { csvCell, toCsv } from "@/lib/crm/csv";
import { chatRequestSchema } from "@/lib/chat/schema";
import { activeSocialLinks, brand } from "@/config/brand";
import { services } from "@/config/services";

describe("markdown rendering", () => {
  it("strips scripts, event handlers and javascript: links", () => {
    const html = renderMarkdown(
      '# Title\n\n<script>alert(1)</script>\n\n<img src="https://x.test/a.png" onerror="alert(1)">\n\n[bad](javascript:alert(1)) [ok](https://example.com)',
    );
    expect(html).not.toMatch(/<script|onerror|javascript:/);
    expect(html).toContain("<h2>Title</h2>");
    expect(html).toMatch(/<a href="https:\/\/example.com" rel="noopener noreferrer nofollow" target="_blank">ok<\/a>/);
  });
  it("only allows https images", () => {
    expect(renderMarkdown("![x](http://insecure.test/a.png)")).not.toContain("http://insecure.test");
  });
  it("estimates reading time", () => {
    expect(readingMinutes("word ".repeat(440))).toBe(2);
    expect(readingMinutes("short")).toBe(1);
  });
  it("slugifies titles", () => {
    expect(slugify("  Why Personal Branding Matters!  ")).toBe("why-personal-branding-matters");
  });
});

describe("CSV export", () => {
  it("neutralises spreadsheet formulas", () => {
    expect(csvCell("=1+1")).toBe("'=1+1");
    expect(csvCell("+91 98400")).toBe("'+91 98400");
    expect(csvCell("-1")).toBe("'-1");
    expect(csvCell("@SUM(A1)")).toBe("'@SUM(A1)");
  });
  it("quotes commas, quotes and newlines", () => {
    expect(csvCell('a,"b"\nc')).toBe('"a,""b""\nc"');
  });
  it("joins arrays and blanks nulls", () => {
    expect(csvCell(["A", "B"])).toBe("A; B");
    expect(csvCell(null)).toBe("");
  });
  it("builds rows with CRLF", () => {
    expect(toCsv(["h1", "h2"], [["a", "b"]])).toBe("h1,h2\r\na,b\r\n");
  });
});

describe("analytics privacy", () => {
  it("drops personal data and unknown keys", () => {
    expect(
      sanitizeParams({
        service: "web-development",
        email: "someone@example.com",
        location: "someone@example.com",
        page_path: "+91 98400 11111",
        challenge: "secret",
      }),
    ).toEqual({ service: "web-development" });
  });
});

describe("rate limiting", () => {
  it("allows up to the limit inside the window", () => {
    __resetMemoryRateLimit();
    const t = 1_000_000;
    expect([1, 2, 3].map(() => memoryRateLimit("k", 2, 1000, t))).toEqual([true, true, false]);
    expect(memoryRateLimit("k", 2, 1000, t + 1001)).toBe(true);
  });
});

describe("CRM filters", () => {
  it("removes PostgREST filter syntax from search terms", () => {
    expect(safeSearchTerm("a,b).or(id.eq.1")).not.toMatch(/[,().]/);
  });
  it("ignores invalid filter values", () => {
    const f = parseLeadFilters({ status: "hacked", page: "-4", q: "Arun" });
    expect(f.q).toBe("Arun");
    expect(f.status).toBeUndefined();
    expect(f.page).toBeUndefined();
  });
});

describe("chat request validation", () => {
  const sessionId = "0b6f2a3e-1c2d-4e5f-8a9b-0c1d2e3f4a5b";
  it("requires alternating turns starting and ending with the visitor", () => {
    expect(chatRequestSchema.safeParse({ sessionId, messages: [{ role: "user", content: "Hi" }] }).success).toBe(true);
    expect(chatRequestSchema.safeParse({ sessionId, messages: [{ role: "assistant", content: "Hi" }] }).success).toBe(false);
    expect(
      chatRequestSchema.safeParse({
        sessionId,
        messages: [
          { role: "user", content: "a" },
          { role: "user", content: "b" },
        ],
      }).success,
    ).toBe(false);
    expect(chatRequestSchema.safeParse({ sessionId, messages: [{ role: "user", content: "x".repeat(1201) }] }).success).toBe(false);
  });
});

describe("business content rules", () => {
  it("has four services with ten offerings each", () => {
    expect(services).toHaveLength(4);
    for (const s of services) expect(s.offerings).toHaveLength(10);
  });
  it("hides social links until real URLs exist", () => {
    expect(activeSocialLinks().every((l) => l.url.startsWith("https://"))).toBe(true);
  });
  it("keeps the official phone number", () => {
    expect(brand.phone.e164).toBe("+919843757270");
  });
});

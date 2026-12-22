import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo/jsonld";

describe("brand name search", () => {
  it("sends www visitors to the main address permanently", async () => {
    const rules = await nextConfig.redirects!();
    expect(rules).toContainEqual({
      source: "/:path*",
      has: [{ type: "host", value: "www.prixamedia.digital" }],
      destination: "https://prixamedia.digital/:path*",
      permanent: true,
    });
  });

  it("gives search engines the business name and its spellings", () => {
    for (const data of [organizationJsonLd(), websiteJsonLd()]) {
      expect(data.name).toBe("Prixa Media");
      expect(data.alternateName).toContain("PrixaMedia");
    }
  });
});

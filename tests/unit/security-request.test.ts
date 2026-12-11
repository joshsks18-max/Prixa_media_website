import { describe, expect, it } from "vitest";
import { clientIp } from "@/lib/security/request";

describe("clientIp", () => {
  it("prefers Netlify's own client IP header over a visitor-supplied X-Forwarded-For", () => {
    const h = new Headers({ "x-nf-client-connection-ip": "203.0.113.7", "x-forwarded-for": "1.2.3.4, 203.0.113.7" });
    expect(clientIp(h)).toBe("203.0.113.7");
  });

  it("falls back to X-Forwarded-For, then X-Real-IP, off Netlify", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "198.51.100.2, 10.0.0.1" }))).toBe("198.51.100.2");
    expect(clientIp(new Headers({ "x-real-ip": "198.51.100.3" }))).toBe("198.51.100.3");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});

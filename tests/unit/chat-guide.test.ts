import { describe, expect, it } from "vitest";
import {
  guideFaqs,
  guideIntro,
  guideQuestions,
  guideResult,
  recommendServices,
  summariseAnswers,
} from "@/config/chat-guide";
import { services } from "@/config/services";
import { enquiryFieldsSchema } from "@/lib/validation/enquiry";

const allSlugs = services.map((s) => s.slug);

describe("guided chat recommendations", () => {
  it("points a clinic that wants visibility and trust to personal branding", () => {
    expect(recommendServices({ businessType: "health", challenge: "visibility", goal: "trust" })).toEqual([
      "personal-branding",
    ]);
  });
  it("points a local business with few enquiries to digital marketing", () => {
    expect(recommendServices({ businessType: "local", challenge: "enquiries", goal: "customers" })).toEqual([
      "digital-marketing",
    ]);
  });
  it("can recommend two services when the answers point to both", () => {
    expect(recommendServices({ businessType: "startup", challenge: "website", goal: "customers" })).toEqual([
      "web-development",
      "digital-marketing",
    ]);
  });
  it("recommends automation for manual work", () => {
    expect(recommendServices({ businessType: "company", challenge: "manual", goal: "time" })).toEqual([
      "business-automation",
    ]);
  });
  it("recommends all four when several things need attention", () => {
    expect(recommendServices({ businessType: "other", challenge: "several", goal: "trust" })).toEqual(allSlugs);
    expect(recommendServices({ businessType: "other", challenge: "manual", goal: "together" })).toEqual(allSlugs);
  });
  it("always returns only real services, for every combination of answers", () => {
    const [a, b, c] = guideQuestions;
    for (const x of a.options)
      for (const y of b.options)
        for (const z of c.options) {
          const recs = recommendServices({ businessType: x.id, challenge: y.id, goal: z.id });
          expect(recs.length).toBeGreaterThan(0);
          for (const r of recs) expect(allSlugs).toContain(r);
        }
  });
});

describe("guided chat lead summary", () => {
  it("summarises the answers in plain words and passes enquiry validation", () => {
    const summary = summariseAnswers({ businessType: "health", challenge: "visibility", goal: "trust" });
    expect(summary).toContain("Business type: Doctor, clinic or healthcare.");
    expect(summary).toContain("Main challenge: Not enough people know about my business.");
    const parsed = enquiryFieldsSchema.safeParse({
      fullName: "Test Person",
      phone: "98437 57270",
      email: "test@example.com",
      services: ["Personal Branding"],
      challenges: summary,
      consentContact: true,
    });
    expect(parsed.success).toBe(true);
  });
});

describe("guided chat copy", () => {
  const copy = [
    guideIntro.greeting,
    ...guideQuestions.flatMap((q) => [q.prompt, ...q.options.map((o) => o.label)]),
    ...Object.values(guideResult),
  ].join(" ");
  it("never quotes prices or promises results", () => {
    expect(copy).not.toMatch(/₹|rs\.?\s?\d|\$\d|guarantee|%|roi|roas|double your/i);
  });
  it("says plainly that it is not an AI", () => {
    expect(guideIntro.greeting).toMatch(/not an AI/);
  });
  it("answers common questions from the site FAQ", () => {
    expect(guideFaqs.length).toBeGreaterThanOrEqual(3);
    expect(guideFaqs.map((f) => f.q)).toContain("How much do your services cost?");
  });
});

import { describe, expect, it } from "vitest";
import { enquiryFieldsSchema, enquiryRequestSchema, fieldErrors, toggleService } from "@/lib/validation/enquiry";
import { normalizePhone } from "@/lib/validation/phone";

const valid = {
  fullName: "Test Visitor",
  businessName: "Test Sweets",
  phone: "98400 11111",
  email: "visitor@example.com",
  services: ["Digital Marketing"],
  challenges: "We want more enquiries from Coimbatore.",
  consentContact: true,
};

describe("normalizePhone", () => {
  it("normalises Indian numbers to E.164", () => {
    expect(normalizePhone("98400 11111")).toBe("+919840011111");
    expect(normalizePhone("+91 98400-11111")).toBe("+919840011111");
    expect(normalizePhone("098400 11111")).toBe("+919840011111");
    expect(normalizePhone("0091 98400 11111")).toBe("+919840011111");
  });
  it("accepts international numbers with a country code", () => {
    expect(normalizePhone("+44 20 7946 0958")).toBe("+442079460958");
  });
  it("rejects junk", () => {
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("call me")).toBeNull();
    expect(normalizePhone("")).toBeNull();
  });
});

describe("enquiry schema", () => {
  it("accepts a valid enquiry and defaults optional consents to false", () => {
    const r = enquiryFieldsSchema.parse(valid);
    expect(r.consentMarketingEmail).toBe(false);
    expect(r.consentWhatsapp).toBe(false);
  });
  it("requires contact consent", () => {
    const r = enquiryFieldsSchema.safeParse({ ...valid, consentContact: false });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).consentContact).toMatch(/agree/);
  });
  it("rejects unknown services and empty selections", () => {
    expect(enquiryFieldsSchema.safeParse({ ...valid, services: [] }).success).toBe(false);
    expect(enquiryFieldsSchema.safeParse({ ...valid, services: ["Free iPhone"] }).success).toBe(false);
  });
  it("accepts several individual services together", () => {
    expect(
      enquiryFieldsSchema.safeParse({ ...valid, services: ["Personal Branding", "Digital Marketing", "Web Development", "Business Automation"] }).success,
    ).toBe(true);
  });
  it("accepts each exclusive option on its own", () => {
    expect(enquiryFieldsSchema.safeParse({ ...valid, services: ["Complete Business Growth Solution"] }).success).toBe(true);
    expect(enquiryFieldsSchema.safeParse({ ...valid, services: ["Not Sure Yet"] }).success).toBe(true);
  });
  it("rejects an exclusive option combined with anything else", () => {
    const both = enquiryFieldsSchema.safeParse({ ...valid, services: ["Complete Business Growth Solution", "Not Sure Yet"] });
    expect(both.success).toBe(false);
    if (!both.success) expect(fieldErrors(both.error).services).toMatch(/on their own/);
    expect(enquiryFieldsSchema.safeParse({ ...valid, services: ["Digital Marketing", "Not Sure Yet"] }).success).toBe(false);
    expect(enquiryFieldsSchema.safeParse({ ...valid, services: ["Web Development", "Complete Business Growth Solution"] }).success).toBe(false);
  });
  it("rejects angle brackets in names, bad emails and over-long challenge text", () => {
    expect(enquiryFieldsSchema.safeParse({ ...valid, fullName: "<script>" }).success).toBe(false);
    expect(enquiryFieldsSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
    expect(enquiryFieldsSchema.safeParse({ ...valid, challenges: "x".repeat(2001) }).success).toBe(false);
    expect(enquiryFieldsSchema.safeParse({ ...valid, challenges: "short" }).success).toBe(false);
  });
  it("has no budget field", () => {
    expect(Object.keys(enquiryFieldsSchema.shape)).not.toContain("budget");
  });
  it("rejects a filled honeypot and a bad idempotency key", () => {
    const base = { ...valid, idempotencyKey: "0b6f2a3e-1c2d-4e5f-8a9b-0c1d2e3f4a5b", utm: {} };
    expect(enquiryRequestSchema.safeParse(base).success).toBe(true);
    expect(enquiryRequestSchema.safeParse({ ...base, website: "http://spam" }).success).toBe(false);
    expect(enquiryRequestSchema.safeParse({ ...base, idempotencyKey: "abc" }).success).toBe(false);
  });
});

describe("toggleService", () => {
  const growth = "Complete Business Growth Solution";
  const notSure = "Not Sure Yet";
  it("lets the four individual services be combined", () => {
    let s: string[] = [];
    s = toggleService(s, "Personal Branding", true);
    s = toggleService(s, "Digital Marketing", true);
    s = toggleService(s, "Web Development", true);
    s = toggleService(s, "Business Automation", true);
    expect(s).toEqual(["Personal Branding", "Digital Marketing", "Web Development", "Business Automation"]);
    expect(toggleService(s, "Web Development", false)).toEqual(["Personal Branding", "Digital Marketing", "Business Automation"]);
  });
  it("an exclusive option clears everything else", () => {
    expect(toggleService(["Personal Branding", "Digital Marketing"], growth, true)).toEqual([growth]);
    expect(toggleService([growth], notSure, true)).toEqual([notSure]);
  });
  it("unticking the exclusive option leaves nothing selected", () => {
    expect(toggleService([notSure], notSure, false)).toEqual([]);
  });
  it("an individual service replaces an exclusive option", () => {
    expect(toggleService([notSure], "Web Development", true)).toEqual(["Web Development"]);
  });
});

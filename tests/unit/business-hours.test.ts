import { describe, expect, it } from "vitest";
import { addBusinessDays, isWithinBusinessHours, nextOpening, responseDueAt } from "@/lib/business-hours";

// Build a Date from an IST wall-clock time.
const ist = (s: string) => new Date(`${s}+05:30`);
const iso = (s: string) => ist(s).toISOString();

describe("business hours (IST, Mon–Sat 9 AM–6 PM)", () => {
  it("knows when the office is open", () => {
    expect(isWithinBusinessHours(ist("2026-12-10T10:00:00"))).toBe(true); // Thursday
    expect(isWithinBusinessHours(ist("2026-12-10T18:00:00"))).toBe(false);
    expect(isWithinBusinessHours(ist("2026-12-10T08:59:00"))).toBe(false);
    expect(isWithinBusinessHours(ist("2026-12-12T11:00:00"))).toBe(true); // Saturday
    expect(isWithinBusinessHours(ist("2026-12-13T11:00:00"))).toBe(false); // Sunday
  });
  it("finds the next opening", () => {
    expect(nextOpening(ist("2026-12-10T07:30:00")).toISOString()).toBe(iso("2026-12-10T09:00:00"));
    expect(nextOpening(ist("2026-12-12T19:00:00")).toISOString()).toBe(iso("2026-12-14T09:00:00")); // Sat night -> Mon
  });
  it("counts the one-hour response window in business time only", () => {
    expect(responseDueAt(ist("2026-12-10T10:15:00")).toISOString()).toBe(iso("2026-12-10T11:15:00"));
    expect(responseDueAt(ist("2026-12-10T17:30:00")).toISOString()).toBe(iso("2026-12-11T09:30:00"));
    expect(responseDueAt(ist("2026-12-13T12:00:00")).toISOString()).toBe(iso("2026-12-14T10:00:00"));
  });
  it("adds business days, skipping Sundays, landing at 10 AM", () => {
    expect(addBusinessDays(ist("2026-12-11T15:00:00"), 2).toISOString()).toBe(iso("2026-12-14T10:00:00")); // Fri + 2 = Mon
    expect(addBusinessDays(ist("2026-12-10T15:00:00"), 5).toISOString()).toBe(iso("2026-12-16T10:00:00"));
  });
});

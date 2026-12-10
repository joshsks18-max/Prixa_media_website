import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { planEnquiryJobs } from "@/lib/comm/plan";
import { decideJob, type JobRow, type LeadState } from "@/lib/comm/decide";
import { defaultAutomation, parseAutomation } from "@/lib/comm/settings";
import { signUnsubscribe, verifyUnsubscribe } from "@/lib/comm/unsubscribe";
import { verifyMetaSignature } from "@/lib/comm/whatsapp";

const allOn = { email_confirmation: true, whatsapp_confirmation: true, followups: true, owner_notifications: true, owner_reminders: true };
const providersOn = { email: true, whatsapp: true, scheduledFollowups: true, ownerEmail: true };
const providersOff = { email: false, whatsapp: false, scheduledFollowups: false, ownerEmail: false };
const now = new Date("2026-12-10T06:00:00Z");

describe("planEnquiryJobs", () => {
  it("queues nothing with default settings or with providers off", () => {
    const consent = { marketingEmail: true, whatsapp: true };
    expect(planEnquiryJobs({ now, providers: providersOn, automation: defaultAutomation, consent })).toEqual([]);
    expect(planEnquiryJobs({ now, providers: providersOff, automation: allOn, consent })).toEqual([]);
  });
  it("respects consent", () => {
    const jobs = planEnquiryJobs({ now, providers: providersOn, automation: allOn, consent: { marketingEmail: false, whatsapp: false } });
    expect(jobs.map((j) => `${j.kind}:${j.channel}`)).toEqual(["enquiry_confirmation:email", "owner_new_lead:email"]);
  });
  it("schedules two follow-ups after business days with marketing consent", () => {
    const jobs = planEnquiryJobs({ now, providers: providersOn, automation: allOn, consent: { marketingEmail: true, whatsapp: true } });
    expect(jobs.map((j) => `${j.kind}:${j.channel}`)).toEqual([
      "enquiry_confirmation:email",
      "enquiry_confirmation:whatsapp",
      "owner_new_lead:email",
      "followup_1:email",
      "followup_2:email",
    ]);
    const f1 = jobs.find((j) => j.kind === "followup_1")!;
    const f2 = jobs.find((j) => j.kind === "followup_2")!;
    expect(new Date(f1.scheduled_for) > now).toBe(true);
    expect(new Date(f2.scheduled_for) > new Date(f1.scheduled_for)).toBe(true);
  });
  it("parses bad settings safely (everything off)", () => {
    expect(parseAutomation("nonsense")).toEqual(defaultAutomation);
    expect(parseAutomation(null)).toEqual(defaultAutomation);
    expect(parseAutomation({ followups: true }).followups).toBe(true);
    expect(Object.values(defaultAutomation).every((v) => v === false)).toBe(true);
  });
});

describe("decideJob", () => {
  const job = (kind: JobRow["kind"], channel: JobRow["channel"] = "email"): JobRow => ({
    id: "j",
    lead_id: "l",
    kind,
    channel,
    attempts: 1,
    max_attempts: 5,
    idempotency_key: "k",
    payload: {},
  });
  const lead: LeadState = {
    status: "new",
    archived_at: null,
    unsubscribed_at: null,
    automation_paused: false,
    marketing_email_consent: true,
    whatsapp_consent: true,
    last_contacted_at: null,
    responded_at: null,
  };
  const ctx = { automation: allOn, providers: { email: true, whatsapp: true, ownerEmail: true, followups: true } };

  it("sends a follow-up to an untouched lead", () => {
    expect(decideJob(job("followup_1"), lead, ctx)).toEqual({ action: "send" });
  });
  it.each([
    [{ status: "contacted" }, /already contacted/],
    [{ last_contacted_at: "2026-12-10" }, /contacted/],
    [{ responded_at: "2026-12-10" }, /responded/],
    [{ unsubscribed_at: "2026-12-10" }, /Unsubscribed/],
    [{ automation_paused: true }, /paused/],
    [{ archived_at: "2026-12-10" }, /archived/],
    [{ marketing_email_consent: false }, /consent/],
  ])("stops follow-ups when %o", (patch, reason) => {
    const d = decideJob(job("followup_2"), { ...lead, ...patch } as LeadState, ctx);
    expect(d.action).toBe("skip");
    if (d.action === "skip") expect(d.reason).toMatch(reason);
  });
  it("re-checks flags, settings and consent at send time", () => {
    expect(decideJob(job("enquiry_confirmation"), lead, { ...ctx, providers: { ...ctx.providers, email: false } }).action).toBe("skip");
    expect(decideJob(job("enquiry_confirmation", "whatsapp"), { ...lead, whatsapp_consent: false }, ctx).action).toBe("skip");
    expect(decideJob(job("owner_new_lead"), lead, { ...ctx, automation: { ...allOn, owner_notifications: false } }).action).toBe("skip");
    expect(decideJob(job("followup_1"), lead, { ...ctx, automation: { ...allOn, followups: false } }).action).toBe("skip");
  });
  it("skips jobs for deleted leads", () => {
    expect(decideJob(job("enquiry_confirmation"), null, ctx).action).toBe("skip");
  });
});

describe("signed tokens", () => {
  const secret = "s".repeat(32);
  const id = "4f6c7c2e-6f1b-4a5e-9a59-2c3a1d2e3f4a";
  it("verifies unsubscribe tokens and rejects tampering", () => {
    const t = signUnsubscribe(id, secret);
    expect(verifyUnsubscribe(t, secret)).toBe(id);
    expect(verifyUnsubscribe(t.slice(0, -1) + (t.endsWith("A") ? "B" : "A"), secret)).toBeNull();
    expect(verifyUnsubscribe(`${id}.abc`, secret)).toBeNull();
    expect(verifyUnsubscribe("not-a-token", secret)).toBeNull();
    expect(verifyUnsubscribe(t, "o".repeat(32))).toBeNull();
  });
  it("verifies Meta webhook signatures", () => {
    const body = '{"entry":[]}';
    const sig = "sha256=" + createHmac("sha256", "app-secret").update(body).digest("hex");
    expect(verifyMetaSignature(body, sig, "app-secret")).toBe(true);
    expect(verifyMetaSignature(body + " ", sig, "app-secret")).toBe(false);
    expect(verifyMetaSignature(body, null, "app-secret")).toBe(false);
    expect(verifyMetaSignature(body, "sha1=abc", "app-secret")).toBe(false);
  });
});

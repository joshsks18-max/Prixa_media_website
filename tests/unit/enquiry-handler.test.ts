import { beforeEach, describe, expect, it, vi } from "vitest";
import { handleEnquiry, type EnquiryDeps } from "@/lib/enquiry/handle";

const body = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    fullName: "Test Visitor",
    businessName: "Test Motors",
    phone: "+91 98400 11111",
    email: "visitor@example.com",
    services: ["Web Development"],
    challenges: "Our website is slow and gets no enquiries.",
    consentContact: true,
    consentMarketingEmail: true,
    consentWhatsapp: false,
    idempotencyKey: "0b6f2a3e-1c2d-4e5f-8a9b-0c1d2e3f4a5b",
    source: "website_form",
    utm: { utm_source: "google" },
    website: "",
    elapsedMs: 8000,
    ...over,
  });

type RpcCall = [string, { p: Record<string, unknown> }];

function makeDeps(rpcResult: { data: unknown; error: { message: string } | null } = { data: [{ lead_id: "L1", reference: "PM-1001", created: true }], error: null }) {
  const rpc = vi.fn<(...args: RpcCall) => Promise<typeof rpcResult>>(async () => rpcResult);
  const deps: EnquiryDeps = {
    db: {
      rpc: rpc as unknown as NonNullable<EnquiryDeps["db"]>["rpc"],
      from: () => ({
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { value: { email_confirmation: true, followups: true } } }) }) }),
      }),
    },
    now: () => new Date("2026-12-10T06:00:00Z"),
    ipHash: "hash",
    userAgent: "test",
    sameOrigin: true,
    rateLimit: async () => true,
    verifyTurnstile: async () => true,
    turnstileRequired: false,
    providers: { email: true, whatsapp: false, scheduledFollowups: true, ownerEmail: false },
    onCreated: vi.fn(),
  };
  return { deps, rpc };
}

describe("handleEnquiry", () => {
  let ctx: ReturnType<typeof makeDeps>;
  beforeEach(() => {
    ctx = makeDeps();
  });

  it("stores a valid enquiry and returns the reference", async () => {
    const r = await handleEnquiry(body(), ctx.deps);
    expect(r).toEqual({ status: 201, body: { ok: true, reference: "PM-1001" } });
    const [fn, args] = ctx.rpc.mock.calls[0]!;
    expect(fn).toBe("submit_enquiry");
    const p = args.p;
    expect(p.phone_e164).toBe("+919840011111");
    expect(p.utm_source).toBe("google");
    expect((p.jobs as { kind: string }[]).map((j) => j.kind)).toEqual(["enquiry_confirmation", "followup_1", "followup_2"]);
    const consents = p.consents as { type: string; granted: boolean; wording: string }[];
    expect(consents.find((c) => c.type === "whatsapp")?.granted).toBe(false);
    expect(consents.every((c) => c.wording.length > 20)).toBe(true);
    expect(ctx.deps.onCreated).toHaveBeenCalledOnce();
  });

  it("queues no messages when the owner has not switched automations on", async () => {
    const { deps, rpc } = makeDeps();
    deps.db!.from = () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) });
    await handleEnquiry(body(), deps);
    expect(rpc.mock.calls[0]![1].p.jobs).toEqual([]);
    expect(deps.onCreated).not.toHaveBeenCalled();
  });

  it("returns 503 with phone/WhatsApp guidance when the database is not configured", async () => {
    const r = await handleEnquiry(body(), { ...ctx.deps, db: null });
    expect(r.status).toBe(503);
    expect(r.body.fallback).toBe(true);
    expect(String(r.body.error)).toMatch(/WhatsApp or call/);
  });

  it("never reports success when the insert fails", async () => {
    const { deps } = makeDeps({ data: null, error: { message: "boom" } });
    const r = await handleEnquiry(body(), deps);
    expect(r.status).toBe(500);
    expect(r.body.ok).toBeUndefined();
    expect(deps.onCreated).not.toHaveBeenCalled();
  });

  it("is idempotent: a repeat returns 200 with the same reference and queues nothing new", async () => {
    const { deps } = makeDeps({ data: [{ lead_id: "L1", reference: "PM-1001", created: false }], error: null });
    const r = await handleEnquiry(body(), deps);
    expect(r).toEqual({ status: 200, body: { ok: true, reference: "PM-1001" } });
    expect(deps.onCreated).not.toHaveBeenCalled();
  });

  it("blocks cross-site posts, oversized bodies, bad JSON, bots and floods", async () => {
    expect((await handleEnquiry(body(), { ...ctx.deps, sameOrigin: false })).status).toBe(403);
    expect((await handleEnquiry("x".repeat(20_000), ctx.deps)).status).toBe(413);
    expect((await handleEnquiry("{not json", ctx.deps)).status).toBe(400);
    expect((await handleEnquiry(body({ website: "spam" }), ctx.deps)).status).toBe(400);
    expect((await handleEnquiry(body({ elapsedMs: 500 }), ctx.deps)).status).toBe(429);
    expect((await handleEnquiry(body(), { ...ctx.deps, rateLimit: async () => false })).status).toBe(429);
    expect((await handleEnquiry(body(), { ...ctx.deps, turnstileRequired: true, verifyTurnstile: async () => false })).status).toBe(400);
    expect(ctx.rpc).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input", async () => {
    const r = await handleEnquiry(body({ email: "nope", services: [] }), ctx.deps);
    expect(r.status).toBe(422);
    expect(Object.keys(r.body.fieldErrors as object)).toEqual(expect.arrayContaining(["email", "services"]));
  });
});

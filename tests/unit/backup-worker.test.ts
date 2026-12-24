import { describe, expect, it, vi } from "vitest";
import { runBackup } from "@/workers/backup/worker.mjs";

const COPY = '{"tables":{"leads":[]}}';

function setup(responses: (url: string, body?: string) => Response) {
  const store = new Map<string, string>();
  const puts: { key: string; ttl?: number }[] = [];
  const env = {
    BACKUP_URL: "https://db.example/backup",
    BACKUP_KEY: "k",
    BACKUPS: {
      get: async (key: string, type?: string) => {
        const v = store.get(key) ?? null;
        return v && type === "json" ? JSON.parse(v) : v;
      },
      put: async (key: string, value: string, opts?: { expirationTtl?: number }) => {
        store.set(key, value);
        puts.push({ key, ttl: opts?.expirationTtl });
      },
    },
  };
  const fetcher = vi.fn(async (url: string, init: RequestInit) => responses(url, init.body as string | undefined));
  return { env, store, puts, fetcher, run: (day: string) => runBackup(env, new Date(day), fetcher as unknown as typeof fetch) };
}
const healthy = (match = true) => (url: string) =>
  url.endsWith("/verify") ? Response.json({ ok: match, tables: { leads: { rows: 0, match } } }) : new Response(COPY);

describe("weekly backup worker", () => {
  it("stores a checked copy, keeps the latest for good and older ones for 12 weeks", async () => {
    const t = setup(healthy());
    expect(await t.run("2026-12-22T00:00:00Z")).toBe("done");
    expect(t.store.get("latest")).toBe(COPY);
    expect(t.puts).toContainEqual({ key: "backup:2026-12-22", ttl: 7257600 });
    expect(t.puts).toContainEqual({ key: "latest", ttl: undefined });
    expect(JSON.parse(t.store.get("status")!)).toMatchObject({ ok: true, key: "backup:2026-12-22" });
  });

  it("runs weekly although it wakes daily", async () => {
    const t = setup(healthy());
    await t.run("2026-12-22T00:00:00Z");
    expect(await t.run("2026-12-23T00:00:00Z")).toBe("not due");
    expect(await t.run("2026-12-29T00:00:00Z")).toBe("done");
  });

  it("never replaces the last good copy with one that fails, and tries again the next day", async () => {
    let match = true;
    const t = setup((url) => healthy(match)(url));
    await t.run("2026-12-22T00:00:00Z");
    t.store.set("latest", "last good copy");
    match = false;
    await expect(t.run("2026-12-29T00:00:00Z")).rejects.toThrow("did not match");
    expect(t.store.get("latest")).toBe("last good copy");
    expect(JSON.parse(t.store.get("status")!)).toMatchObject({ ok: false, lastGoodAt: "2026-12-22T00:00:00.000Z" });
    match = true;
    expect(await t.run("2026-12-30T00:00:00Z")).toBe("done");
  });

  it("does not store an error page as a backup", async () => {
    const t = setup(() => new Response("nope", { status: 500 }));
    await expect(t.run("2026-12-22T00:00:00Z")).rejects.toThrow("500");
    expect([...t.store.keys()]).toEqual(["status"]);
  });
});

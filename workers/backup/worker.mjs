/**
 * Weekly backup, storage side. A separate Cloudflare Worker ("prixa-backup") with no public address.
 * It wakes once a day and takes a backup when the last good one is about a week old, so a failed day is retried the next day.
 * Copies are kept in the private KV namespace "prixa-backups":
 *   backup:YYYY-MM-DD  one per week, removed after 12 weeks
 *   latest             the newest copy that passed its practice restore, never removed
 *   status             date, size, row counts and any error (no customer details)
 */
const WEEK_MS = 6.5 * 24 * 60 * 60 * 1000;
const KEEP_SECONDS = 12 * 7 * 24 * 60 * 60;

export async function runBackup(env, now = new Date(), fetcher = fetch) {
  const status = (await env.BACKUPS.get("status", "json")) ?? {};
  if (status.lastGoodAt && now - new Date(status.lastGoodAt) < WEEK_MS) return "not due";

  const call = async (path, body) => {
    const res = await fetcher(`${env.BACKUP_URL}${path}`, { method: "POST", headers: { Authorization: `Bearer ${env.BACKUP_KEY}` }, body });
    if (!res.ok) throw new Error(`Backup service answered ${res.status}`);
    return res.text();
  };

  try {
    const copy = await call("");
    if (!copy.startsWith("{") || !copy.includes('"leads"')) throw new Error("The backup is incomplete");
    const key = `backup:${now.toISOString().slice(0, 10)}`;
    await env.BACKUPS.put(key, copy, { expirationTtl: KEEP_SECONDS });

    // Practice restore from the stored copy, not from memory, so storage is checked too.
    const stored = await env.BACKUPS.get(key);
    if (stored !== copy) throw new Error("The stored copy differs from the backup");
    const check = JSON.parse(await call("/verify", stored));
    if (!check.ok) throw new Error("The practice restore did not match the live data");

    await env.BACKUPS.put("latest", copy);
    await env.BACKUPS.put(
      "status",
      JSON.stringify({ ok: true, lastGoodAt: now.toISOString(), key, bytes: new TextEncoder().encode(copy).length, tables: check.tables }),
    );
    return "done";
  } catch (e) {
    await env.BACKUPS.put("status", JSON.stringify({ ...status, ok: false, lastTriedAt: now.toISOString(), error: String(e.message).slice(0, 200) }));
    throw e;
  }
}

const worker = {
  async scheduled(_event, env) {
    console.log("backup:", await runBackup(env));
  },
};
export default worker;

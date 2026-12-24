/**
 * Weekly backup, database side. Called only by the "prixa-backup" Cloudflare Worker (workers/backup).
 *   POST /backup          returns a full copy of the CRM and blog data as JSON
 *   POST /backup/verify   practice restore: loads the posted backup into temporary tables, compares it with the live
 *                         data, then rolls everything back. Nothing in the real tables is changed.
 * Runs on Supabase (Deno), not in Next.js. Deploy with verify_jwt off: the key check below replaces it.
 */
import postgres from "npm:postgres@3.4.7";
import { exportSql, LIST_TABLES_SQL, practiceSql } from "./backup-sql.mjs";
import { KEY_SHA256 } from "./key-hash.mjs";

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

/** Only the hash of the random 256-bit key is kept here. The key itself exists only as a secret of the Worker. */
async function authorised(req: Request) {
  const key = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key))) === KEY_SHA256;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST" || !(await authorised(req))) return new Response("Not found", { status: 404 });
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false, onnotice: () => {} });
  try {
    if (new URL(req.url).pathname.endsWith("/verify")) return Response.json(await practiceRestore(sql, await req.text()));

    const tables = (await sql.unsafe(LIST_TABLES_SQL)).map((r) => r.name as string);
    const [{ backup }] = await sql.unsafe(exportSql(tables));
    return new Response(backup, { headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch (e) {
    // The message can quote a customer's row, so only the Postgres code leaves this function.
    const code = (e as { code?: string }).code ?? (e as Error).name;
    console.error("backup failed", code);
    return Response.json({ error: code }, { status: 500 });
  } finally {
    await sql.end({ timeout: 2 });
  }
});

async function practiceRestore(sql: ReturnType<typeof postgres>, text: string) {
  const backup = JSON.parse(text);
  const result: Record<string, { rows: number; match: boolean }> = {};
  const rollback = new Error("rollback");
  try {
    await sql.begin("isolation level repeatable read", async (tx) => {
      for (const [table, rows] of Object.entries(backup.tables)) {
        const q = practiceSql(table);
        await tx.unsafe(q.create);
        await tx.unsafe(q.load, [JSON.stringify(rows)]);
        const [live] = await tx.unsafe(q.live);
        const [copy] = await tx.unsafe(q.practice);
        result[table] = { rows: copy.rows, match: copy.rows === live.rows && copy.hash === live.hash };
      }
      throw rollback;
    });
  } catch (e) {
    if (e !== rollback) throw e;
  }
  const names = Object.keys(result);
  return { ok: names.length > 0 && names.every((t) => result[t].match), tables: result };
}

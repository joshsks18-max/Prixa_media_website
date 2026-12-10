import { processDueJobs } from "@/lib/comm/worker";
import { sendOwnerReminders } from "@/lib/comm/reminders";
import { serverEnv } from "@/lib/server-env";
import { safeEqual } from "@/lib/security/secret";

/**
 * Scheduled worker endpoint. Call every 5–15 minutes from a scheduler (Supabase pg_cron + pg_net,
 * GitHub Actions, or the host's cron) with header `Authorization: Bearer <CRON_SECRET>`.
 */
async function run(request: Request) {
  const secret = serverEnv().CRON_SECRET;
  const auth = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!secret || !safeEqual(auth, secret)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const jobs = await processDueJobs({ limit: 50 });
  const reminders = await sendOwnerReminders();
  return Response.json({ ok: true, jobs, reminders }, { headers: { "Cache-Control": "no-store" } });
}

export const GET = run;
export const POST = run;

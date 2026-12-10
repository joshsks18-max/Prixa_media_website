import "server-only";

/**
 * Two-layer rate limiting:
 * 1. In-memory sliding window (per server instance, instant, no I/O).
 * 2. Database-backed window via public.rate_limit_hit (shared across instances) when Supabase is configured.
 */
const windows = new Map<string, number[]>();

export function memoryRateLimit(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  const arr = (windows.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) {
    windows.set(key, arr);
    return false;
  }
  arr.push(now);
  windows.set(key, arr);
  if (windows.size > 5000) {
    // Prevent unbounded growth: drop the oldest keys.
    for (const k of Array.from(windows.keys()).slice(0, 1000)) windows.delete(k);
  }
  return true;
}

export function __resetMemoryRateLimit() {
  windows.clear();
}

type RpcClient = {
  rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }>;
};

export async function dbRateLimit(client: RpcClient, bucket: string, keyHash: string, windowSeconds: number, max: number) {
  const { data, error } = await client.rpc("rate_limit_hit", {
    p_bucket: bucket,
    p_key: keyHash,
    p_window_seconds: windowSeconds,
    p_max: max,
  });
  if (error) return true; // fail open on infrastructure errors; the memory limiter still applies
  return data === true;
}

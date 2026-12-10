import { z } from "zod";
import { LEAD_SOURCES, LEAD_STATUSES } from "./status";
import { enquiryServiceOptions } from "@/config/services";

export const leadFiltersSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  status: z.enum(LEAD_STATUSES).optional().catch(undefined),
  source: z.enum(LEAD_SOURCES).optional().catch(undefined),
  service: z.enum(enquiryServiceOptions).optional().catch(undefined),
  view: z.enum(["active", "archived", "overdue"]).optional().catch(undefined),
  sort: z.enum(["newest", "oldest", "follow_up", "name"]).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(1000).optional().catch(undefined),
});
export type LeadFilters = z.infer<typeof leadFiltersSchema>;

export function parseLeadFilters(sp: Record<string, string | string[] | undefined>): LeadFilters {
  const flat: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(sp)) flat[k] = Array.isArray(v) ? v[0] : v;
  return leadFiltersSchema.parse(flat);
}

/** Escapes characters that have meaning inside a PostgREST ilike/or filter. */
export function safeSearchTerm(q: string): string {
  return q.replace(/[%_,()*\\:."']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

type Query = {
  or: (f: string) => Query;
  eq: (c: string, v: unknown) => Query;
  is: (c: string, v: null) => Query;
  not: (c: string, op: string, v: unknown) => Query;
  lt: (c: string, v: string) => Query;
  contains: (c: string, v: unknown) => Query;
  order: (c: string, o: { ascending: boolean; nullsFirst?: boolean }) => Query;
};

/** Applies the list filters to a Supabase query builder. */
export function applyLeadFilters<Q>(query: Q, f: LeadFilters, now = new Date()): Q {
  let q = query as unknown as Query;
  if (f.q) {
    const term = safeSearchTerm(f.q);
    if (term) q = q.or(`full_name.ilike.*${term}*,business_name.ilike.*${term}*,email.ilike.*${term}*,phone_e164.ilike.*${term.replace(/\s/g, "")}*,reference.ilike.*${term}*`);
  }
  if (f.status) q = q.eq("status", f.status);
  if (f.source) q = q.eq("source", f.source);
  if (f.service) q = q.contains("services", [f.service]);
  if (f.view === "archived") q = q.not("archived_at", "is", null);
  else q = q.is("archived_at", null);
  if (f.view === "overdue") q = q.lt("follow_up_at", now.toISOString()).not("status", "in", "(won,lost)");
  switch (f.sort) {
    case "oldest":
      q = q.order("created_at", { ascending: true });
      break;
    case "follow_up":
      q = q.order("follow_up_at", { ascending: true, nullsFirst: false });
      break;
    case "name":
      q = q.order("full_name", { ascending: true });
      break;
    default:
      q = q.order("created_at", { ascending: false });
  }
  return q as unknown as Q;
}

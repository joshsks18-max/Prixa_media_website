import "server-only";
import type { AdminContext } from "@/lib/auth/require-admin";

export async function audit(admin: AdminContext, action: string, entity: string, entityId?: string | null, metadata: Record<string, unknown> = {}) {
  await admin.supabase.from("audit_logs").insert({
    actor_id: admin.user.id,
    action: action.slice(0, 80),
    entity: entity.slice(0, 60),
    entity_id: entityId ?? null,
    metadata,
  });
}

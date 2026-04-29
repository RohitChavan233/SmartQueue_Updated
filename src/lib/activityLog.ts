import { supabase } from "@/integrations/supabase/client";

/**
 * Best-effort activity log insert. Never throws — logging should not break flows.
 */
export async function logActivity(params: {
  userId: string;
  action: string;
  entityType?: string;
  entityId?: string;
  details?: string;
}) {
  try {
    await supabase.from("activity_logs").insert({
      user_id: params.userId,
      action: params.action,
      entity_type: params.entityType ?? null,
      entity_id: params.entityId ?? null,
      details: params.details ?? null,
    });
  } catch (e) {
    console.warn("Activity log failed:", e);
  }
}

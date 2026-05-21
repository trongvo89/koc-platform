import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { ActorType } from "@/lib/types";

export async function logActivity(params: {
  org_id: string;
  campaign_id?: string | null;
  campaign_koc_id?: string | null;
  actor_type: ActorType;
  action: string;
  metadata?: Record<string, unknown>;
}) {
  const supabase = createSupabaseAdminClient();
  await supabase.from("activity_log").insert({
    org_id: params.org_id,
    campaign_id: params.campaign_id ?? null,
    campaign_koc_id: params.campaign_koc_id ?? null,
    actor_type: params.actor_type,
    action: params.action,
    metadata: params.metadata ?? {},
  });
}

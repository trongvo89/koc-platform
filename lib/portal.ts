import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function loadCampaignByClientToken(token: string) {
  const db = createSupabaseAdminClient();
  const { data } = await db
    .from("campaigns")
    .select("*, client:clients(*)")
    .eq("client_token", token)
    .single();
  return data;
}

export async function loadCampaignKocByToken(token: string) {
  const db = createSupabaseAdminClient();
  const { data } = await db
    .from("campaign_kocs")
    .select("*, koc:kocs(*), campaign:campaigns(*, client:clients(*)), video_submissions(*)")
    .eq("koc_token", token)
    .single();
  return data;
}

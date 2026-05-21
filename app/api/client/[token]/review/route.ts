import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { loadCampaignByClientToken } from "@/lib/portal";
import { logActivity } from "@/lib/activity";

export async function POST(req: Request, { params }: { params: { token: string } }) {
  const campaign = await loadCampaignByClientToken(params.token);
  if (!campaign) return NextResponse.json({ error: "invalid token" }, { status: 404 });
  const body = await req.json();
  const decision = body.decision as "approved" | "rejected";
  if (!["approved", "rejected"].includes(decision)) {
    return NextResponse.json({ error: "bad decision" }, { status: 400 });
  }
  const db = createSupabaseAdminClient();
  const update: Record<string, unknown> = { status: decision };
  if (decision === "approved") update.approved_at = new Date().toISOString();
  const { data, error } = await db
    .from("campaign_kocs")
    .update(update)
    .eq("id", body.campaign_koc_id)
    .eq("campaign_id", campaign.id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await logActivity({
    org_id: campaign.org_id,
    campaign_id: campaign.id,
    campaign_koc_id: data.id,
    actor_type: "client",
    action: decision === "approved" ? "koc_approved" : "koc_rejected",
  });
  return NextResponse.json(data);
}

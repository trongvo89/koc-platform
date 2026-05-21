import { NextResponse } from "next/server";
import { getOrgId } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const orgId = await getOrgId();
  const body = await req.json();
  const value = Number(body.value);
  if (!value || value < 1) return NextResponse.json({ error: "invalid value" }, { status: 400 });
  const db = createSupabaseAdminClient();
  const { data: campaign } = await db
    .from("campaigns")
    .select("id")
    .eq("id", params.id)
    .eq("org_id", orgId)
    .single();
  if (!campaign) return NextResponse.json({ error: "not found" }, { status: 404 });
  await db
    .from("campaign_kocs")
    .update({ video_required: value })
    .eq("campaign_id", campaign.id);
  await logActivity({
    org_id: orgId,
    campaign_id: campaign.id,
    actor_type: "admin",
    action: "video_count_updated",
    metadata: { value, scope: "all" },
  });
  return NextResponse.json({ ok: true });
}

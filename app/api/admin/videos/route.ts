import { NextResponse } from "next/server";
import { getOrgId } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";

export async function PATCH(req: Request) {
  const orgId = await getOrgId();
  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const db = createSupabaseAdminClient();

  // Verify org via join
  const { data: video } = await db
    .from("video_submissions")
    .select("*, campaign_kocs(campaign_id, id, video_required, campaigns(org_id))")
    .eq("id", body.id)
    .single();
  if (!video || (video as any).campaign_kocs.campaigns.org_id !== orgId) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const { data, error } = await db
    .from("video_submissions")
    .update({
      review_status: body.review_status,
      reject_reason: body.reject_reason || null,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", body.id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const ck = (video as any).campaign_kocs;
  await logActivity({
    org_id: orgId,
    campaign_id: ck.campaign_id,
    campaign_koc_id: ck.id,
    actor_type: "admin",
    action: body.review_status === "approved" ? "video_approved" : "video_rejected",
    metadata: { video_id: body.id, reason: body.reject_reason },
  });

  // If approved → check if all videos done → mark KOC completed.
  if (body.review_status === "approved") {
    const { count } = await db
      .from("video_submissions")
      .select("id", { count: "exact", head: true })
      .eq("campaign_koc_id", ck.id)
      .eq("review_status", "approved");
    if ((count ?? 0) >= ck.video_required) {
      await db
        .from("campaign_kocs")
        .update({ status: "completed", completed_at: new Date().toISOString() })
        .eq("id", ck.id);
      await logActivity({
        org_id: orgId,
        campaign_id: ck.campaign_id,
        campaign_koc_id: ck.id,
        actor_type: "admin",
        action: "koc_completed",
      });
    }
  } else if (body.review_status === "rejected") {
    // bring status back to posting for re-submission
    await db
      .from("campaign_kocs")
      .update({ status: "posting" })
      .eq("id", ck.id)
      .neq("status", "completed");
  }

  return NextResponse.json(data);
}

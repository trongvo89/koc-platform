import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { loadCampaignKocByToken } from "@/lib/portal";
import { logActivity } from "@/lib/activity";
import { sendEmail, emailTemplates } from "@/lib/email";

export async function POST(req: Request, { params }: { params: { token: string } }) {
  const ck = await loadCampaignKocByToken(params.token);
  if (!ck) return NextResponse.json({ error: "invalid token" }, { status: 404 });
  const body = await req.json();
  if (!body.video_url) return NextResponse.json({ error: "video_url required" }, { status: 400 });

  const db = createSupabaseAdminClient();
  const { data: video, error } = await db
    .from("video_submissions")
    .insert({
      campaign_koc_id: ck.id,
      video_url: body.video_url,
      platform: body.platform || null,
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await logActivity({
    org_id: (ck as any).campaign.org_id,
    campaign_id: ck.campaign_id,
    campaign_koc_id: ck.id,
    actor_type: "koc",
    action: "video_submitted",
    metadata: { url: body.video_url, platform: body.platform },
  });

  // Count non-rejected submissions
  const { count } = await db
    .from("video_submissions")
    .select("id", { count: "exact", head: true })
    .eq("campaign_koc_id", ck.id)
    .neq("review_status", "rejected");

  if ((count ?? 0) >= ck.video_required && ck.status !== "submitted" && ck.status !== "completed") {
    await db.from("campaign_kocs").update({ status: "submitted" }).eq("id", ck.id);
    // notify agency
    const { data: users } = await db
      .from("users")
      .select("email")
      .eq("org_id", (ck as any).campaign.org_id);
    const tpl = emailTemplates.kocSubmitted((ck as any).koc.name, ck.video_required, (ck as any).campaign.name);
    for (const u of users ?? []) await sendEmail({ to: u.email, ...tpl });
  }

  return NextResponse.json(video);
}

import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { loadCampaignByClientToken } from "@/lib/portal";
import { logActivity } from "@/lib/activity";
import { sendEmail, emailTemplates } from "@/lib/email";
import { appUrl } from "@/lib/utils";

export async function POST(req: Request, { params }: { params: { token: string } }) {
  const campaign = await loadCampaignByClientToken(params.token);
  if (!campaign) return NextResponse.json({ error: "invalid token" }, { status: 404 });
  const body = await req.json();
  const db = createSupabaseAdminClient();
  const { data: ck, error } = await db
    .from("campaign_kocs")
    .update({ status: "sample_sent", sample_sent_at: new Date().toISOString() })
    .eq("id", body.campaign_koc_id)
    .eq("campaign_id", campaign.id)
    .select("*, koc:kocs(email, name)")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const koc = (ck as any).koc;
  if (koc?.email) {
    const link = appUrl(`/k/${ck.koc_token}`);
    const tpl = emailTemplates.kocSampleConfirm(campaign.name, link);
    await sendEmail({ to: koc.email, ...tpl });
  }

  await logActivity({
    org_id: campaign.org_id,
    campaign_id: campaign.id,
    campaign_koc_id: ck.id,
    actor_type: "client",
    action: "sample_sent",
  });

  return NextResponse.json({ ok: true });
}

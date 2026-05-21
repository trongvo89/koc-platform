import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { loadCampaignKocByToken } from "@/lib/portal";
import { logActivity } from "@/lib/activity";
import { sendEmail, emailTemplates } from "@/lib/email";

export async function POST(req: Request, { params }: { params: { token: string } }) {
  const ck = await loadCampaignKocByToken(params.token);
  if (!ck) return NextResponse.json({ error: "invalid token" }, { status: 404 });
  const body = await req.json();
  const received = !!body.received;
  const db = createSupabaseAdminClient();

  if (received) {
    await db
      .from("campaign_kocs")
      .update({ status: "sample_received", sample_received_at: new Date().toISOString() })
      .eq("id", ck.id);
    await logActivity({
      org_id: (ck as any).campaign.org_id,
      campaign_id: ck.campaign_id,
      campaign_koc_id: ck.id,
      actor_type: "koc",
      action: "sample_received",
    });
    // auto progress to posting
    await db.from("campaign_kocs").update({ status: "posting" }).eq("id", ck.id);
  } else {
    await db
      .from("campaign_kocs")
      .update({ status: "sample_issue", notes: body.issue_note ?? null })
      .eq("id", ck.id);
    await logActivity({
      org_id: (ck as any).campaign.org_id,
      campaign_id: ck.campaign_id,
      campaign_koc_id: ck.id,
      actor_type: "koc",
      action: "sample_issue",
      metadata: { note: body.issue_note },
    });
    // notify agency
    const { data: users } = await db
      .from("users")
      .select("email")
      .eq("org_id", (ck as any).campaign.org_id);
    const tpl = emailTemplates.kocSampleIssue((ck as any).koc.name, (ck as any).campaign.name);
    for (const u of users ?? []) await sendEmail({ to: u.email, ...tpl });
  }
  return NextResponse.json({ ok: true });
}

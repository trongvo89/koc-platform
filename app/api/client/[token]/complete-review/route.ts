import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { loadCampaignByClientToken } from "@/lib/portal";
import { logActivity } from "@/lib/activity";
import { sendEmail, emailTemplates } from "@/lib/email";

export async function POST(_req: Request, { params }: { params: { token: string } }) {
  const campaign = await loadCampaignByClientToken(params.token);
  if (!campaign) return NextResponse.json({ error: "invalid token" }, { status: 404 });
  const db = createSupabaseAdminClient();
  const { data: cks } = await db
    .from("campaign_kocs")
    .select("status")
    .eq("campaign_id", campaign.id);
  const approved = cks?.filter((c) => c.status !== "pending_approval" && c.status !== "rejected").length ?? 0;
  const rejected = cks?.filter((c) => c.status === "rejected").length ?? 0;

  await db.from("campaigns").update({ status: "in_progress" }).eq("id", campaign.id);

  // Notify agency users
  const { data: agencyUsers } = await db
    .from("users")
    .select("email")
    .eq("org_id", campaign.org_id);
  const tpl = emailTemplates.clientReviewDone(campaign.name, approved, rejected);
  for (const u of agencyUsers ?? []) {
    await sendEmail({ to: u.email, ...tpl });
  }

  await logActivity({
    org_id: campaign.org_id,
    campaign_id: campaign.id,
    actor_type: "client",
    action: "client_review_completed",
    metadata: { approved, rejected },
  });

  return NextResponse.json({ ok: true });
}

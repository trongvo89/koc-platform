import { NextResponse } from "next/server";
import { getOrgId } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";
import { sendEmail, emailTemplates } from "@/lib/email";
import { appUrl } from "@/lib/utils";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const orgId = await getOrgId();
  const db = createSupabaseAdminClient();
  const { data: campaign } = await db
    .from("campaigns")
    .select("*, client:clients(*)")
    .eq("id", params.id)
    .eq("org_id", orgId)
    .single();
  if (!campaign) return NextResponse.json({ error: "not found" }, { status: 404 });

  const link = appUrl(`/c/${campaign.client_token}`);
  const tpl = emailTemplates.clientReviewLink(campaign.name, link);
  await sendEmail({ to: campaign.client.email, ...tpl });

  await db.from("campaigns").update({ status: "reviewing" }).eq("id", campaign.id);

  await logActivity({
    org_id: orgId,
    campaign_id: campaign.id,
    actor_type: "admin",
    action: "client_review_link_sent",
    metadata: { to: campaign.client.email, link },
  });
  return NextResponse.json({ ok: true });
}

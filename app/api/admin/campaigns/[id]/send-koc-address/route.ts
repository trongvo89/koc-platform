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
    .select("*")
    .eq("id", params.id)
    .eq("org_id", orgId)
    .single();
  if (!campaign) return NextResponse.json({ error: "not found" }, { status: 404 });

  const { data: cks } = await db
    .from("campaign_kocs")
    .select("*, koc:kocs(name, email)")
    .eq("campaign_id", campaign.id)
    .eq("status", "approved");

  let sent = 0;
  for (const ck of cks ?? []) {
    const koc = (ck as any).koc;
    if (!koc?.email) continue;
    const link = appUrl(`/k/${ck.koc_token}`);
    const tpl = emailTemplates.kocAddressForm(campaign.name, link);
    await sendEmail({ to: koc.email, ...tpl });
    await logActivity({
      org_id: orgId,
      campaign_id: campaign.id,
      campaign_koc_id: ck.id,
      actor_type: "admin",
      action: "address_form_sent",
      metadata: { to: koc.email },
    });
    sent++;
  }
  return NextResponse.json({ sent });
}

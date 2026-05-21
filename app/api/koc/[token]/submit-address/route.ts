import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { loadCampaignKocByToken } from "@/lib/portal";
import { logActivity } from "@/lib/activity";

export async function POST(req: Request, { params }: { params: { token: string } }) {
  const ck = await loadCampaignKocByToken(params.token);
  if (!ck) return NextResponse.json({ error: "invalid token" }, { status: 404 });
  const body = await req.json();
  if (!body.address?.trim()) return NextResponse.json({ error: "address required" }, { status: 400 });
  const db = createSupabaseAdminClient();
  await db
    .from("campaign_kocs")
    .update({ status: "address_submitted", shipping_address: body.address.trim() })
    .eq("id", ck.id);
  await db.from("kocs").update({ address: body.address.trim() }).eq("id", ck.koc_id);
  await logActivity({
    org_id: (ck as any).campaign.org_id,
    campaign_id: ck.campaign_id,
    campaign_koc_id: ck.id,
    actor_type: "koc",
    action: "address_submitted",
  });
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { getOrgId } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";

async function loadCampaign(id: string, orgId: string) {
  const db = createSupabaseAdminClient();
  const { data } = await db
    .from("campaigns")
    .select("*")
    .eq("id", id)
    .eq("org_id", orgId)
    .single();
  return data;
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const orgId = await getOrgId();
  const campaign = await loadCampaign(params.id, orgId);
  if (!campaign) return NextResponse.json({ error: "not found" }, { status: 404 });
  const body = await req.json();
  const db = createSupabaseAdminClient();
  const rows = (body.koc_ids as string[]).map((koc_id) => ({
    campaign_id: campaign.id,
    koc_id,
    video_required: campaign.default_video_count,
  }));
  const { data, error } = await db.from("campaign_kocs").insert(rows).select();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  for (const r of data ?? []) {
    await logActivity({
      org_id: orgId,
      campaign_id: campaign.id,
      campaign_koc_id: r.id,
      actor_type: "admin",
      action: "koc_added",
    });
  }
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const orgId = await getOrgId();
  const campaign = await loadCampaign(params.id, orgId);
  if (!campaign) return NextResponse.json({ error: "not found" }, { status: 404 });
  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const db = createSupabaseAdminClient();

  if (body.action === "mark_sample_sent") {
    const { data, error } = await db
      .from("campaign_kocs")
      .update({ status: "sample_sent", sample_sent_at: new Date().toISOString() })
      .eq("id", body.id)
      .eq("campaign_id", campaign.id)
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await logActivity({
      org_id: orgId,
      campaign_id: campaign.id,
      campaign_koc_id: data.id,
      actor_type: "admin",
      action: "sample_sent",
    });
    return NextResponse.json(data);
  }

  const update: Record<string, unknown> = {};
  if (body.video_required !== undefined) update.video_required = body.video_required;
  if (body.notes !== undefined) update.notes = body.notes;
  const { data, error } = await db
    .from("campaign_kocs")
    .update(update)
    .eq("id", body.id)
    .eq("campaign_id", campaign.id)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (body.video_required !== undefined) {
    await logActivity({
      org_id: orgId,
      campaign_id: campaign.id,
      campaign_koc_id: data.id,
      actor_type: "admin",
      action: "video_count_updated",
      metadata: { value: body.video_required },
    });
  }
  return NextResponse.json(data);
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const orgId = await getOrgId();
  const campaign = await loadCampaign(params.id, orgId);
  if (!campaign) return NextResponse.json({ error: "not found" }, { status: 404 });
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const db = createSupabaseAdminClient();
  await logActivity({
    org_id: orgId,
    campaign_id: campaign.id,
    campaign_koc_id: id,
    actor_type: "admin",
    action: "koc_removed",
  });
  const { error } = await db
    .from("campaign_kocs")
    .delete()
    .eq("id", id)
    .eq("campaign_id", campaign.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

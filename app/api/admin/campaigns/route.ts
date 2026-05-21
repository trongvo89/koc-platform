import { NextResponse } from "next/server";
import { getOrgId } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";

export async function POST(req: Request) {
  const orgId = await getOrgId();
  const body = await req.json();
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("campaigns")
    .insert({
      org_id: orgId,
      client_id: body.client_id,
      name: body.name,
      description: body.description || null,
      default_video_count: body.default_video_count || 1,
      deadline: body.deadline || null,
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await logActivity({
    org_id: orgId,
    campaign_id: data.id,
    actor_type: "admin",
    action: "campaign_created",
    metadata: { name: data.name },
  });
  return NextResponse.json(data);
}

export async function PATCH(req: Request) {
  const orgId = await getOrgId();
  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const db = createSupabaseAdminClient();
  const update: Record<string, unknown> = {};
  if (body.name !== undefined) update.name = body.name;
  if (body.description !== undefined) update.description = body.description;
  if (body.status !== undefined) update.status = body.status;
  if (body.default_video_count !== undefined) update.default_video_count = body.default_video_count;
  if (body.deadline !== undefined) update.deadline = body.deadline || null;
  const { data, error } = await db
    .from("campaigns")
    .update(update)
    .eq("id", body.id)
    .eq("org_id", orgId)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data);
}

export async function DELETE(req: Request) {
  const orgId = await getOrgId();
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const db = createSupabaseAdminClient();
  const { error } = await db.from("campaigns").delete().eq("id", id).eq("org_id", orgId);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

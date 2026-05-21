import { NextResponse } from "next/server";
import { getOrgId } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

async function syncVerticals(kocId: string, ids: string[]) {
  const db = createSupabaseAdminClient();
  await db.from("koc_verticals").delete().eq("koc_id", kocId);
  if (ids.length) {
    await db.from("koc_verticals").insert(ids.map((vertical_id) => ({ koc_id: kocId, vertical_id })));
  }
}

export async function POST(req: Request) {
  const orgId = await getOrgId();
  const body = await req.json();
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("kocs")
    .insert({
      org_id: orgId,
      name: body.name,
      phone: body.phone || null,
      email: body.email || null,
      city: body.city || null,
      address: body.address || null,
      notes: body.notes || null,
      channels: body.channels ?? [],
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await syncVerticals(data.id, body.vertical_ids ?? []);
  return NextResponse.json(data);
}

export async function PATCH(req: Request) {
  const orgId = await getOrgId();
  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("kocs")
    .update({
      name: body.name,
      phone: body.phone || null,
      email: body.email || null,
      city: body.city || null,
      address: body.address || null,
      notes: body.notes || null,
      channels: body.channels ?? [],
    })
    .eq("id", body.id)
    .eq("org_id", orgId)
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  await syncVerticals(data.id, body.vertical_ids ?? []);
  return NextResponse.json(data);
}

export async function DELETE(req: Request) {
  const orgId = await getOrgId();
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const db = createSupabaseAdminClient();
  const { error } = await db.from("kocs").delete().eq("id", id).eq("org_id", orgId);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { getOrgId } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const orgId = await getOrgId();
  const body = await req.json();
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("clients")
    .insert({
      org_id: orgId,
      company: body.company,
      contact_name: body.contact_name,
      email: body.email,
      phone: body.phone || null,
    })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data);
}

export async function PATCH(req: Request) {
  const orgId = await getOrgId();
  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const db = createSupabaseAdminClient();
  const { data, error } = await db
    .from("clients")
    .update({
      company: body.company,
      contact_name: body.contact_name,
      email: body.email,
      phone: body.phone || null,
    })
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
  const { error } = await db.from("clients").delete().eq("id", id).eq("org_id", orgId);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

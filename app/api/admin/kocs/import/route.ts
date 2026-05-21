import { NextResponse } from "next/server";
import { getOrgId } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { Channel } from "@/lib/types";

type ImportRow = {
  name?: string;
  phone?: string;
  email?: string;
  city?: string;
  address?: string;
  notes?: string;
  tiktok_url?: string;
  youtube_url?: string;
  instagram_url?: string;
  facebook_url?: string;
  followers?: string;
  vertical?: string;
  existing_id?: string;
  dup_action?: "update" | "skip" | "insert";
};

export async function POST(req: Request) {
  const orgId = await getOrgId();
  const body = (await req.json()) as { rows: ImportRow[]; bulk_vertical_ids?: string[] };
  const db = createSupabaseAdminClient();

  const { data: verticals } = await db.from("verticals").select("*").eq("org_id", orgId);
  const vertMap = new Map<string, string>(); // slug/lowercased name -> id
  verticals?.forEach((v) => {
    vertMap.set(v.slug.toLowerCase(), v.id);
    vertMap.set(v.name.toLowerCase(), v.id);
  });

  let inserted = 0,
    updated = 0,
    skipped = 0,
    errors = 0;
  const bulkVerticalIds = body.bulk_vertical_ids ?? [];

  for (const r of body.rows) {
    try {
      if (r.dup_action === "skip") {
        skipped++;
        continue;
      }
      const channels: Channel[] = [];
      const followers = r.followers ? Number(String(r.followers).replace(/[^0-9]/g, "")) : undefined;
      const platforms: [keyof ImportRow, string][] = [
        ["tiktok_url", "tiktok"],
        ["youtube_url", "youtube"],
        ["instagram_url", "instagram"],
        ["facebook_url", "facebook"],
      ];
      for (const [key, platform] of platforms) {
        const url = r[key];
        if (url && typeof url === "string") {
          channels.push({
            platform: platform as Channel["platform"],
            url,
            followers,
          });
        }
      }

      const payload = {
        name: r.name!,
        phone: r.phone || null,
        email: r.email || null,
        city: r.city || null,
        address: r.address || null,
        notes: r.notes || null,
        channels,
      };

      let kocId: string;
      if (r.existing_id && r.dup_action === "update") {
        const { data, error } = await db
          .from("kocs")
          .update(payload)
          .eq("id", r.existing_id)
          .eq("org_id", orgId)
          .select("id")
          .single();
        if (error || !data) throw error;
        kocId = data.id;
        updated++;
      } else {
        const { data, error } = await db
          .from("kocs")
          .insert({ org_id: orgId, ...payload })
          .select("id")
          .single();
        if (error || !data) throw error;
        kocId = data.id;
        inserted++;
      }

      // verticals
      const vertIds = new Set<string>(bulkVerticalIds);
      if (r.vertical) {
        const match = vertMap.get(r.vertical.toLowerCase().trim());
        if (match) vertIds.add(match);
      }
      if (vertIds.size) {
        await db
          .from("koc_verticals")
          .upsert(
            Array.from(vertIds).map((vertical_id) => ({ koc_id: kocId, vertical_id })),
            { onConflict: "koc_id,vertical_id", ignoreDuplicates: true },
          );
      }
    } catch (e) {
      errors++;
      console.error("import row failed", e);
    }
  }

  return NextResponse.json({ inserted, updated, skipped, errors });
}

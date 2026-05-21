import Link from "next/link";
import { getOrgId } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Upload } from "lucide-react";
import { KocPool } from "./koc-pool";

export const dynamic = "force-dynamic";

export default async function KocsPage() {
  const orgId = await getOrgId();
  const db = createSupabaseAdminClient();

  const [kocsRes, vertRes, ckRes] = await Promise.all([
    db
      .from("kocs")
      .select("*, koc_verticals(vertical:verticals(*))")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false }),
    db.from("verticals").select("*").eq("org_id", orgId).order("name"),
    db.from("campaign_kocs").select("koc_id"),
  ]);

  const campaignCounts: Record<string, number> = {};
  ckRes.data?.forEach((c) => {
    campaignCounts[c.koc_id] = (campaignCounts[c.koc_id] ?? 0) + 1;
  });

  const kocs = (kocsRes.data ?? []).map((k: any) => ({
    ...k,
    verticals: (k.koc_verticals ?? []).map((kv: any) => kv.vertical).filter(Boolean),
    campaign_count: campaignCounts[k.id] ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold">KOC pool</h1>
          <p className="text-sm text-muted-foreground">
            Quản lý danh sách KOC. Tổng: {kocs.length}.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/admin/kocs/import"><Upload className="h-4 w-4" /> Import file</Link>
          </Button>
        </div>
      </div>
      <Card>
        <CardContent className="p-4 md:p-6">
          <KocPool initial={kocs} verticals={vertRes.data ?? []} />
        </CardContent>
      </Card>
    </div>
  );
}

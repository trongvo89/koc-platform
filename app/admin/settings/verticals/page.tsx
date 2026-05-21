import { getOrgId } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VerticalsManager } from "./verticals-manager";

export const dynamic = "force-dynamic";

export default async function VerticalsPage() {
  const orgId = await getOrgId();
  const db = createSupabaseAdminClient();
  const { data: verticals } = await db
    .from("verticals")
    .select("*")
    .eq("org_id", orgId)
    .order("name");

  const { data: counts } = await db
    .from("koc_verticals")
    .select("vertical_id");
  const countMap: Record<string, number> = {};
  counts?.forEach((c) => {
    countMap[c.vertical_id] = (countMap[c.vertical_id] ?? 0) + 1;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Verticals / Ngành hàng</h1>
        <p className="text-sm text-muted-foreground">Tag phân loại KOC theo ngành hàng.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Danh sách tag</CardTitle>
        </CardHeader>
        <CardContent>
          <VerticalsManager initial={verticals ?? []} counts={countMap} />
        </CardContent>
      </Card>
    </div>
  );
}

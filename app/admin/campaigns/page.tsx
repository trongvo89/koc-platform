import Link from "next/link";
import { getOrgId } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus } from "lucide-react";
import { CAMPAIGN_STATUS_LABELS } from "@/lib/types";
import { formatDateShort } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CampaignsPage() {
  const orgId = await getOrgId();
  const db = createSupabaseAdminClient();
  const { data: campaigns } = await db
    .from("campaigns")
    .select("*, client:clients(company)")
    .eq("org_id", orgId)
    .order("created_at", { ascending: false });

  const ids = (campaigns ?? []).map((c) => c.id);
  const progress: Record<string, { total: number; done: number; kocs: number }> = {};
  if (ids.length) {
    const { data: cks } = await db
      .from("campaign_kocs")
      .select("campaign_id, video_required, status")
      .in("campaign_id", ids);
    cks?.forEach((c) => {
      const p = (progress[c.campaign_id] = progress[c.campaign_id] || { total: 0, done: 0, kocs: 0 });
      p.total += c.video_required;
      p.kocs += 1;
      if (c.status === "completed") p.done += c.video_required;
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Campaigns</h1>
          <p className="text-sm text-muted-foreground">{campaigns?.length ?? 0} campaign.</p>
        </div>
        <Button asChild>
          <Link href="/admin/campaigns/new"><Plus className="h-4 w-4" /> Tạo campaign</Link>
        </Button>
      </div>

      <Card>
        <CardContent className="p-4 md:p-6">
          {!campaigns || campaigns.length === 0 ? (
            <div className="text-sm text-muted-foreground py-8 text-center">Chưa có campaign nào.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-muted-foreground border-b">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Tên</th>
                    <th className="py-2 pr-4 font-medium">Client</th>
                    <th className="py-2 pr-4 font-medium">Trạng thái</th>
                    <th className="py-2 pr-4 font-medium">KOC</th>
                    <th className="py-2 pr-4 font-medium">Video</th>
                    <th className="py-2 pr-4 font-medium">Deadline</th>
                  </tr>
                </thead>
                <tbody>
                  {campaigns.map((c: any) => {
                    const p = progress[c.id] ?? { total: 0, done: 0, kocs: 0 };
                    return (
                      <tr key={c.id} className="border-b last:border-0 hover:bg-muted/30">
                        <td className="py-3 pr-4">
                          <Link className="font-medium hover:underline" href={`/admin/campaigns/${c.id}`}>
                            {c.name}
                          </Link>
                        </td>
                        <td className="py-3 pr-4">{c.client?.company ?? "—"}</td>
                        <td className="py-3 pr-4">
                          <Badge variant="secondary">{CAMPAIGN_STATUS_LABELS[c.status as keyof typeof CAMPAIGN_STATUS_LABELS]}</Badge>
                        </td>
                        <td className="py-3 pr-4">{p.kocs}</td>
                        <td className="py-3 pr-4">{p.done}/{p.total}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{formatDateShort(c.deadline)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

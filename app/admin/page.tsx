import Link from "next/link";
import { getOrgId } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CAMPAIGN_STATUS_LABELS } from "@/lib/types";
import { Megaphone, Users, Clock, CheckCheck, Plus } from "lucide-react";
import { formatDateShort } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const orgId = await getOrgId();
  const db = createSupabaseAdminClient();

  const [activeCampaigns, kocCount, pendingVideos, completedVideos, recent] = await Promise.all([
    db
      .from("campaigns")
      .select("id", { count: "exact", head: true })
      .eq("org_id", orgId)
      .in("status", ["reviewing", "in_progress"]),
    db.from("kocs").select("id", { count: "exact", head: true }).eq("org_id", orgId),
    db
      .from("video_submissions")
      .select("id, campaign_kocs!inner(campaign_id, campaigns!inner(org_id))", { count: "exact", head: true })
      .eq("review_status", "pending")
      .eq("campaign_kocs.campaigns.org_id", orgId),
    db
      .from("video_submissions")
      .select("id, campaign_kocs!inner(campaign_id, campaigns!inner(org_id))", { count: "exact", head: true })
      .eq("review_status", "approved")
      .eq("campaign_kocs.campaigns.org_id", orgId),
    db
      .from("campaigns")
      .select("id, name, status, deadline, default_video_count, client:clients(company)")
      .eq("org_id", orgId)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const recentCampaigns = recent.data ?? [];

  // For each recent campaign, fetch totals.
  const campaignIds = recentCampaigns.map((c) => c.id);
  let progressMap: Record<string, { total: number; done: number }> = {};
  if (campaignIds.length) {
    const { data: cks } = await db
      .from("campaign_kocs")
      .select("campaign_id, video_required, status")
      .in("campaign_id", campaignIds);
    const totals: Record<string, number> = {};
    const dones: Record<string, number> = {};
    cks?.forEach((c) => {
      totals[c.campaign_id] = (totals[c.campaign_id] ?? 0) + c.video_required;
      if (c.status === "completed") {
        dones[c.campaign_id] = (dones[c.campaign_id] ?? 0) + c.video_required;
      }
    });
    progressMap = Object.fromEntries(
      campaignIds.map((id) => [id, { total: totals[id] ?? 0, done: dones[id] ?? 0 }]),
    );
  }

  const metrics = [
    { label: "Campaign đang chạy", value: activeCampaigns.count ?? 0, icon: Megaphone },
    { label: "Tổng KOC", value: kocCount.count ?? 0, icon: Users },
    { label: "Video chờ duyệt", value: pendingVideos.count ?? 0, icon: Clock },
    { label: "Video đã duyệt", value: completedVideos.count ?? 0, icon: CheckCheck },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Tổng quan campaign & KOC</p>
        </div>
        <Button asChild>
          <Link href="/admin/campaigns/new"><Plus className="h-4 w-4" /> Tạo campaign</Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <Card key={m.label}>
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">{m.label}</CardTitle>
              <m.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-semibold">{m.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Campaign gần đây</CardTitle>
        </CardHeader>
        <CardContent>
          {recentCampaigns.length === 0 ? (
            <div className="text-sm text-muted-foreground py-6 text-center">
              Chưa có campaign nào. <Link className="underline" href="/admin/campaigns/new">Tạo campaign đầu tiên</Link>.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-muted-foreground border-b">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Tên</th>
                    <th className="py-2 pr-4 font-medium">Client</th>
                    <th className="py-2 pr-4 font-medium">Trạng thái</th>
                    <th className="py-2 pr-4 font-medium">Tiến độ</th>
                    <th className="py-2 pr-4 font-medium">Deadline</th>
                  </tr>
                </thead>
                <tbody>
                  {recentCampaigns.map((c: any) => {
                    const p = progressMap[c.id] ?? { total: 0, done: 0 };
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
                        <td className="py-3 pr-4">
                          {p.done}/{p.total}
                        </td>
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

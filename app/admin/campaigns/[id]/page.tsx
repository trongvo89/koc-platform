import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrgId } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { CAMPAIGN_STATUS_LABELS } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { KocsTab } from "./kocs-tab";
import { VideosTab } from "./videos-tab";
import { TimelineTab } from "./timeline-tab";

export const dynamic = "force-dynamic";

export default async function CampaignDetailPage({ params }: { params: { id: string } }) {
  const orgId = await getOrgId();
  const db = createSupabaseAdminClient();
  const { data: campaign } = await db
    .from("campaigns")
    .select("*, client:clients(*)")
    .eq("id", params.id)
    .eq("org_id", orgId)
    .single();
  if (!campaign) return notFound();

  const [{ data: campaignKocs }, { data: kocs }, { data: verticals }, { data: activities }] = await Promise.all([
    db
      .from("campaign_kocs")
      .select("*, koc:kocs(*, koc_verticals(vertical:verticals(*))), video_submissions(*)")
      .eq("campaign_id", campaign.id)
      .order("created_at"),
    db
      .from("kocs")
      .select("*, koc_verticals(vertical:verticals(*))")
      .eq("org_id", orgId)
      .order("name"),
    db.from("verticals").select("*").eq("org_id", orgId).order("name"),
    db
      .from("activity_log")
      .select("*")
      .eq("campaign_id", campaign.id)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  const normalized = (campaignKocs ?? []).map((ck: any) => ({
    ...ck,
    koc: {
      ...ck.koc,
      verticals: (ck.koc?.koc_verticals ?? []).map((kv: any) => kv.vertical).filter(Boolean),
    },
  }));

  const kocPool = (kocs ?? []).map((k: any) => ({
    ...k,
    verticals: (k.koc_verticals ?? []).map((kv: any) => kv.vertical).filter(Boolean),
  }));

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/campaigns"><ArrowLeft className="h-4 w-4" /> Quay lại</Link>
        </Button>
      </div>
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{campaign.name}</h1>
          <div className="text-sm text-muted-foreground mt-1">
            Client: <span className="font-medium text-foreground">{campaign.client?.company}</span>
            {campaign.deadline && <span> · Deadline: {formatDate(campaign.deadline)}</span>}
          </div>
          {campaign.description && (
            <p className="text-sm text-muted-foreground mt-2 max-w-2xl">{campaign.description}</p>
          )}
        </div>
        <Badge variant="secondary" className="text-sm">{CAMPAIGN_STATUS_LABELS[campaign.status as keyof typeof CAMPAIGN_STATUS_LABELS]}</Badge>
      </div>

      <Tabs defaultValue="kocs">
        <TabsList>
          <TabsTrigger value="kocs">KOC ({normalized.length})</TabsTrigger>
          <TabsTrigger value="videos">Videos</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
        </TabsList>
        <TabsContent value="kocs">
          <Card>
            <CardContent className="p-4 md:p-6">
              <KocsTab
                campaign={campaign}
                campaignKocs={normalized as any}
                kocPool={kocPool}
                verticals={verticals ?? []}
              />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="videos">
          <Card>
            <CardContent className="p-4 md:p-6">
              <VideosTab campaignKocs={normalized as any} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="timeline">
          <Card>
            <CardContent className="p-4 md:p-6">
              <TimelineTab activities={activities ?? []} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

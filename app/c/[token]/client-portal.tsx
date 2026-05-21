"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "@/components/ui/use-toast";
import { Check, X, Package, ExternalLink, Users } from "lucide-react";
import type { Campaign, CampaignKoc, Koc, Vertical, CampaignKocStatus } from "@/lib/types";
import { VerticalBadge } from "@/components/admin/vertical-badge";
import { PlatformIcon } from "@/components/admin/platform-icon";
import { StatusBadge } from "@/components/admin/status-badge";

type CkFull = CampaignKoc & { koc: Koc & { verticals: Vertical[] } };

export function ClientPortal({
  token,
  campaign,
  campaignKocs,
}: {
  token: string;
  campaign: Campaign & { client: { company: string } };
  campaignKocs: CkFull[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [view, setView] = useState<"review" | "tracking">(
    campaignKocs.every((c) => c.status !== "pending_approval") ? "tracking" : "review",
  );

  async function setReview(ck: CkFull, decision: "approved" | "rejected") {
    setBusyId(ck.id);
    const res = await fetch(`/api/client/${token}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaign_koc_id: ck.id, decision }),
    });
    setBusyId(null);
    if (!res.ok) {
      toast({ title: "Lỗi", variant: "destructive" });
      return;
    }
    router.refresh();
  }

  async function complete() {
    if (!confirm("Xác nhận hoàn tất duyệt? Bạn vẫn có thể đổi sau.")) return;
    const res = await fetch(`/api/client/${token}/complete-review`, { method: "POST" });
    if (res.ok) {
      toast({ title: "Đã gửi kết quả cho agency" });
      setView("tracking");
      router.refresh();
    }
  }

  async function markSent(ck: CkFull) {
    if (!confirm(`Xác nhận đã ship hàng cho ${ck.koc.name}?`)) return;
    setBusyId(ck.id);
    const res = await fetch(`/api/client/${token}/mark-sample-sent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaign_koc_id: ck.id }),
    });
    setBusyId(null);
    if (res.ok) router.refresh();
  }

  const totals = useMemo(() => {
    const approved = campaignKocs.filter((c) => c.status !== "pending_approval" && c.status !== "rejected").length;
    const rejected = campaignKocs.filter((c) => c.status === "rejected").length;
    const pending = campaignKocs.filter((c) => c.status === "pending_approval").length;
    return { approved, rejected, pending };
  }, [campaignKocs]);

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="bg-background border-b">
        <div className="max-w-5xl mx-auto px-4 py-5">
          <div className="text-xs text-muted-foreground uppercase tracking-wide">Client portal</div>
          <h1 className="text-xl md:text-2xl font-semibold mt-1">{campaign.name}</h1>
          <div className="text-sm text-muted-foreground mt-1">{campaign.client.company}</div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-6 space-y-4">
        <div className="flex items-center gap-2">
          <Button
            variant={view === "review" ? "default" : "outline"}
            size="sm"
            onClick={() => setView("review")}
          >
            Duyệt KOC
          </Button>
          <Button
            variant={view === "tracking" ? "default" : "outline"}
            size="sm"
            onClick={() => setView("tracking")}
          >
            Tracking
          </Button>
          <div className="flex-1" />
          <div className="text-xs text-muted-foreground">
            Duyệt: <b className="text-emerald-700">{totals.approved}</b> · Từ chối:{" "}
            <b className="text-red-700">{totals.rejected}</b> · Chờ: <b>{totals.pending}</b>
          </div>
        </div>

        {view === "review" ? (
          <>
            {campaignKocs.length === 0 ? (
              <Card><CardContent className="py-10 text-center text-muted-foreground text-sm">Chưa có KOC.</CardContent></Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {campaignKocs.map((ck) => {
                  const approved = ck.status !== "pending_approval" && ck.status !== "rejected";
                  const rejected = ck.status === "rejected";
                  return (
                    <Card key={ck.id} className="overflow-hidden">
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-semibold">{ck.koc.name}</div>
                            <div className="text-xs text-muted-foreground">{ck.koc.city || "—"}</div>
                          </div>
                          {approved && <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 border">Đã duyệt</Badge>}
                          {rejected && <Badge className="bg-red-100 text-red-800 border-red-200 border">Từ chối</Badge>}
                        </div>
                        <div className="flex gap-1 flex-wrap">
                          {ck.koc.verticals.map((v) => <VerticalBadge key={v.id} v={v} />)}
                        </div>
                        <div className="space-y-1">
                          {(ck.koc.channels || []).map((c, i) => (
                            <a
                              key={i}
                              href={c.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 text-xs text-blue-600 hover:underline"
                            >
                              <PlatformIcon platform={c.platform} className="h-3.5 w-3.5" />
                              <span className="truncate flex-1">{c.username || c.url}</span>
                              {c.followers ? <span className="text-muted-foreground">{c.followers.toLocaleString("vi-VN")}</span> : null}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ))}
                        </div>
                        <div className="flex gap-2 pt-1">
                          <Button
                            size="sm"
                            variant={approved ? "success" : "outline"}
                            className="flex-1"
                            disabled={busyId === ck.id}
                            onClick={() => setReview(ck, "approved")}
                          >
                            <Check className="h-3.5 w-3.5" /> Duyệt
                          </Button>
                          <Button
                            size="sm"
                            variant={rejected ? "destructive" : "outline"}
                            className="flex-1"
                            disabled={busyId === ck.id}
                            onClick={() => setReview(ck, "rejected")}
                          >
                            <X className="h-3.5 w-3.5" /> Từ chối
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
            <div className="flex justify-end pt-4">
              <Button onClick={complete} disabled={totals.pending > 0 && totals.approved === 0}>
                Hoàn tất duyệt
              </Button>
            </div>
          </>
        ) : (
          <TrackingView campaignKocs={campaignKocs} onMarkSent={markSent} busyId={busyId} />
        )}
      </main>
    </div>
  );
}

function TrackingView({
  campaignKocs,
  onMarkSent,
  busyId,
}: {
  campaignKocs: CkFull[];
  onMarkSent: (ck: CkFull) => void;
  busyId: string | null;
}) {
  const approved = campaignKocs.filter((c) => c.status !== "pending_approval" && c.status !== "rejected");
  const totalVideos = approved.reduce((a, c) => a + c.video_required, 0);
  const doneVideos = approved.filter((c) => c.status === "completed").reduce((a, c) => a + c.video_required, 0);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4 flex items-center gap-3">
          <Users className="h-5 w-5 text-muted-foreground" />
          <div className="text-sm">
            <div className="font-medium">{approved.length} KOC đã duyệt</div>
            <div className="text-xs text-muted-foreground">Tổng video: {doneVideos}/{totalVideos}</div>
          </div>
        </CardContent>
      </Card>
      {approved.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-muted-foreground text-sm">Chưa có KOC nào được duyệt.</CardContent></Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground border-b">
                <tr>
                  <th className="px-4 py-3 font-medium">KOC</th>
                  <th className="px-4 py-3 font-medium">Trạng thái</th>
                  <th className="px-4 py-3 font-medium">Địa chỉ</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {approved.map((ck) => (
                  <tr key={ck.id} className="border-b last:border-0">
                    <td className="px-4 py-3 font-medium">{ck.koc.name}</td>
                    <td className="px-4 py-3"><StatusBadge status={ck.status as CampaignKocStatus} /></td>
                    <td className="px-4 py-3 text-xs">{ck.shipping_address || <span className="text-muted-foreground">Chưa có</span>}</td>
                    <td className="px-4 py-3">
                      {ck.status === "address_submitted" && (
                        <Button size="sm" variant="outline" disabled={busyId === ck.id} onClick={() => onMarkSent(ck)}>
                          <Package className="h-3.5 w-3.5" /> Đã gửi mẫu
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

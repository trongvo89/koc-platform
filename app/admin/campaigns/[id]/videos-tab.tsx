"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/use-toast";
import { ExternalLink, Check, X } from "lucide-react";
import type { CampaignKoc, Koc, VideoSubmission, Vertical } from "@/lib/types";
import { PlatformIcon } from "@/components/admin/platform-icon";
import { formatDate } from "@/lib/utils";

type Item = CampaignKoc & { koc: Koc & { verticals: Vertical[] }; video_submissions: VideoSubmission[] };

export function VideosTab({ campaignKocs }: { campaignKocs: Item[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  const allSubs = campaignKocs.flatMap((ck) =>
    (ck.video_submissions ?? []).map((s) => ({ ...s, kocName: ck.koc.name, kocId: ck.koc.id })),
  );

  async function setStatus(id: string, status: "approved" | "rejected") {
    let reason: string | null = null;
    if (status === "rejected") {
      reason = window.prompt("Lý do từ chối?") ?? null;
      if (reason === null) return;
    }
    setBusy(id);
    const res = await fetch(`/api/admin/videos`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, review_status: status, reject_reason: reason }),
    });
    setBusy(null);
    if (res.ok) {
      toast({ title: status === "approved" ? "Đã duyệt video" : "Đã từ chối video" });
      router.refresh();
    } else {
      toast({ title: "Lỗi", variant: "destructive" });
    }
  }

  if (allSubs.length === 0) {
    return <div className="text-sm text-muted-foreground py-10 text-center">Chưa có video nào.</div>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {allSubs.map((s) => (
        <div key={s.id} className="border rounded-md p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="font-medium text-sm">{s.kocName}</div>
            <Badge
              variant="outline"
              className={
                s.review_status === "approved"
                  ? "border-emerald-500 text-emerald-700"
                  : s.review_status === "rejected"
                    ? "border-red-500 text-red-700"
                    : "border-amber-500 text-amber-700"
              }
            >
              {s.review_status}
            </Badge>
          </div>
          <a
            href={s.video_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs text-blue-600 hover:underline break-all"
          >
            <PlatformIcon platform={s.platform} className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="truncate">{s.video_url}</span>
            <ExternalLink className="h-3 w-3 flex-shrink-0" />
          </a>
          <div className="text-[10px] text-muted-foreground">{formatDate(s.submitted_at)}</div>
          {s.reject_reason && (
            <div className="text-xs text-red-700 bg-red-50 p-2 rounded">{s.reject_reason}</div>
          )}
          {s.review_status === "pending" && (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="success"
                className="flex-1"
                disabled={busy === s.id}
                onClick={() => setStatus(s.id, "approved")}
              >
                <Check className="h-3.5 w-3.5" /> Duyệt
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                disabled={busy === s.id}
                onClick={() => setStatus(s.id, "rejected")}
              >
                <X className="h-3.5 w-3.5" /> Từ chối
              </Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

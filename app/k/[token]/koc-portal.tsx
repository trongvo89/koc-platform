"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/use-toast";
import { Check, AlertTriangle, Package, Send, Sparkles, ExternalLink } from "lucide-react";
import type { CampaignKoc, Campaign, Koc, VideoSubmission } from "@/lib/types";
import { PLATFORMS } from "@/lib/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PlatformIcon } from "@/components/admin/platform-icon";

type CkFull = CampaignKoc & {
  koc: Koc;
  campaign: Campaign & { client: { company: string } };
  video_submissions: VideoSubmission[];
};

export function KocPortal({ token, ck }: { token: string; ck: CkFull }) {
  return (
    <div className="min-h-screen bg-muted/20">
      <header className="bg-background border-b">
        <div className="max-w-2xl mx-auto px-4 py-5">
          <div className="text-xs text-muted-foreground uppercase tracking-wide">KOC portal</div>
          <h1 className="text-xl md:text-2xl font-semibold mt-1">{ck.campaign.name}</h1>
          <div className="text-sm text-muted-foreground mt-1">
            Xin chào <b className="text-foreground">{ck.koc.name}</b> · {ck.campaign.client.company}
          </div>
        </div>
      </header>
      <main className="max-w-2xl mx-auto px-4 py-6">
        <StateView token={token} ck={ck} />
      </main>
    </div>
  );
}

function StateView({ token, ck }: { token: string; ck: CkFull }) {
  switch (ck.status) {
    case "approved":
      return <AddressForm token={token} ck={ck} />;
    case "address_submitted":
    case "sample_sent":
    case "sample_issue":
      return <SampleConfirm token={token} ck={ck} />;
    case "sample_received":
    case "posting":
      return <VideoSubmit token={token} ck={ck} />;
    case "submitted":
    case "completed":
      return <Done ck={ck} />;
    case "rejected":
      return (
        <Card>
          <CardContent className="py-10 text-center space-y-2">
            <div className="text-lg font-semibold">Bạn chưa được chọn cho campaign này</div>
            <div className="text-sm text-muted-foreground">Cảm ơn bạn đã quan tâm. Hẹn gặp lại ở các campaign sau!</div>
          </CardContent>
        </Card>
      );
    default:
      return (
        <Card>
          <CardContent className="py-10 text-center space-y-2">
            <div className="text-lg font-semibold">Đang chờ duyệt</div>
            <div className="text-sm text-muted-foreground">Hồ sơ của bạn đang được brand duyệt. Vui lòng quay lại sau.</div>
          </CardContent>
        </Card>
      );
  }
}

function AddressForm({ token, ck }: { token: string; ck: CkFull }) {
  const router = useRouter();
  const [address, setAddress] = useState(ck.shipping_address || ck.koc.address || "");
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (!address.trim()) {
      toast({ title: "Vui lòng điền địa chỉ", variant: "destructive" });
      return;
    }
    setBusy(true);
    const res = await fetch(`/api/koc/${token}/submit-address`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address }),
    });
    setBusy(false);
    if (!res.ok) {
      toast({ title: "Lỗi gửi địa chỉ", variant: "destructive" });
      return;
    }
    toast({ title: "Đã gửi địa chỉ. Cảm ơn bạn!" });
    router.refresh();
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Địa chỉ nhận mẫu</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="text-sm text-muted-foreground">
          Vui lòng cung cấp địa chỉ chính xác để brand gửi mẫu sản phẩm cho bạn.
        </div>
        <div className="space-y-1">
          <Label>Địa chỉ đầy đủ (tỉnh/thành, quận/huyện, phường/xã, số nhà)</Label>
          <Textarea
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            rows={4}
            placeholder="VD: 123 Lý Tự Trọng, P. Bến Thành, Q.1, TP.HCM"
          />
        </div>
        <Button onClick={submit} disabled={busy} className="w-full">
          <Send className="h-4 w-4" /> {busy ? "Đang gửi..." : "Gửi địa chỉ"}
        </Button>
      </CardContent>
    </Card>
  );
}

function SampleConfirm({ token, ck }: { token: string; ck: CkFull }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [issueNote, setIssueNote] = useState("");
  async function confirm(received: boolean) {
    if (!received && !issueNote.trim()) {
      toast({ title: "Vui lòng mô tả vấn đề", variant: "destructive" });
      return;
    }
    setBusy(true);
    const res = await fetch(`/api/koc/${token}/confirm-sample`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ received, issue_note: issueNote || null }),
    });
    setBusy(false);
    if (!res.ok) {
      toast({ title: "Lỗi", variant: "destructive" });
      return;
    }
    router.refresh();
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Package className="h-5 w-5 inline mr-2" />
          {ck.status === "sample_sent" ? "Mẫu đã được gửi" : "Đang chờ brand gửi mẫu"}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm">
          <div className="font-medium mb-1">Địa chỉ giao mẫu</div>
          <div className="rounded bg-muted/40 p-3 text-muted-foreground">{ck.shipping_address}</div>
        </div>
        {ck.status === "sample_sent" ? (
          <>
            <div className="text-sm">Khi nhận được mẫu, vui lòng xác nhận để brand biết:</div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="success" onClick={() => confirm(true)} disabled={busy}>
                <Check className="h-4 w-4" /> Đã nhận
              </Button>
              <Button variant="outline" onClick={() => confirm(false)} disabled={busy}>
                <AlertTriangle className="h-4 w-4" /> Chưa nhận
              </Button>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Nếu có vấn đề, mô tả ngắn:</Label>
              <Textarea
                value={issueNote}
                onChange={(e) => setIssueNote(e.target.value)}
                rows={2}
                placeholder="VD: nhận thiếu hàng, hàng vỡ..."
              />
            </div>
          </>
        ) : ck.status === "sample_issue" ? (
          <div className="rounded bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900">
            Đã ghi nhận sự cố. Agency sẽ liên hệ bạn để xử lý.
          </div>
        ) : (
          <div className="rounded bg-blue-50 border border-blue-200 p-3 text-sm text-blue-900">
            Mẫu đang được chuẩn bị. Bạn sẽ nhận thông báo khi mẫu đã được gửi.
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function VideoSubmit({ token, ck }: { token: string; ck: CkFull }) {
  const router = useRouter();
  const submitted = ck.video_submissions ?? [];
  const slots = Array.from({ length: ck.video_required }, (_, i) => submitted[i] || null);
  const [drafts, setDrafts] = useState<Record<number, { video_url: string; platform: string }>>({});
  const [busy, setBusy] = useState(false);

  async function submitSlot(i: number) {
    const d = drafts[i];
    if (!d?.video_url) {
      toast({ title: "Cần URL video", variant: "destructive" });
      return;
    }
    setBusy(true);
    const res = await fetch(`/api/koc/${token}/submit-video`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ video_url: d.video_url, platform: d.platform || null }),
    });
    setBusy(false);
    if (!res.ok) {
      toast({ title: "Lỗi nộp video", variant: "destructive" });
      return;
    }
    toast({ title: "Đã nộp video" });
    setDrafts({ ...drafts, [i]: { video_url: "", platform: d.platform } });
    router.refresh();
  }

  const totalApproved = submitted.filter((s) => s.review_status === "approved").length;

  return (
    <Card>
      <CardHeader>
        <CardTitle><Sparkles className="h-5 w-5 inline mr-2" /> Nộp video</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm">
          Yêu cầu: <b>{ck.video_required} video</b> · Đã duyệt: {totalApproved}/{ck.video_required}
        </div>
        <div className="space-y-3">
          {slots.map((slot, i) => (
            <div key={i} className="border rounded-md p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold uppercase text-muted-foreground">Video #{i + 1}</div>
                {slot && (
                  <Badge
                    variant="outline"
                    className={
                      slot.review_status === "approved"
                        ? "border-emerald-500 text-emerald-700"
                        : slot.review_status === "rejected"
                          ? "border-red-500 text-red-700"
                          : "border-amber-500 text-amber-700"
                    }
                  >
                    {slot.review_status}
                  </Badge>
                )}
              </div>
              {slot ? (
                <>
                  <a
                    href={slot.video_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-sm text-blue-600 hover:underline break-all"
                  >
                    <PlatformIcon platform={slot.platform} className="h-4 w-4" />
                    <span>{slot.video_url}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  {slot.review_status === "rejected" && slot.reject_reason && (
                    <div className="text-xs text-red-700 bg-red-50 p-2 rounded">
                      Bị từ chối: {slot.reject_reason}. Vui lòng nộp lại video khác.
                    </div>
                  )}
                </>
              ) : (
                <div className="grid grid-cols-12 gap-2">
                  <Select
                    value={drafts[i]?.platform || "tiktok"}
                    onValueChange={(v) =>
                      setDrafts({ ...drafts, [i]: { ...drafts[i], platform: v, video_url: drafts[i]?.video_url ?? "" } })
                    }
                  >
                    <SelectTrigger className="col-span-4"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {PLATFORMS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Paste link video..."
                    value={drafts[i]?.video_url || ""}
                    onChange={(e) =>
                      setDrafts({
                        ...drafts,
                        [i]: { ...drafts[i], video_url: e.target.value, platform: drafts[i]?.platform || "tiktok" },
                      })
                    }
                    className="col-span-8"
                  />
                  <Button
                    size="sm"
                    onClick={() => submitSlot(i)}
                    disabled={busy}
                    className="col-span-12"
                  >
                    <Send className="h-3.5 w-3.5" /> Nộp video #{i + 1}
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function Done({ ck }: { ck: CkFull }) {
  return (
    <Card>
      <CardContent className="py-10 text-center space-y-3">
        <div className="h-12 w-12 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
          <Check className="h-6 w-6" />
        </div>
        <div className="text-lg font-semibold">
          {ck.status === "completed" ? "Hoàn thành! Cảm ơn bạn." : "Bạn đã nộp đủ video!"}
        </div>
        <div className="text-sm text-muted-foreground">
          Agency đang review. Bạn sẽ nhận thông báo khi hoàn tất nghiệm thu.
        </div>
        <div className="text-left max-w-md mx-auto space-y-2 pt-4">
          {(ck.video_submissions ?? []).map((s) => (
            <a
              key={s.id}
              href={s.video_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 border rounded p-2 hover:bg-muted/40 text-sm"
            >
              <PlatformIcon platform={s.platform} className="h-4 w-4" />
              <span className="truncate flex-1">{s.video_url}</span>
              <Badge variant="outline" className="text-[10px]">{s.review_status}</Badge>
            </a>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

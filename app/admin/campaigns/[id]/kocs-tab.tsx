"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/use-toast";
import { Copy, Link as LinkIcon, Mail, Package, Plus, Trash2, UserPlus } from "lucide-react";
import type { Campaign, CampaignKoc, Koc, Vertical } from "@/lib/types";
import { StatusBadge } from "@/components/admin/status-badge";
import { VerticalBadge } from "@/components/admin/vertical-badge";
import { appUrl } from "@/lib/utils";

type KocPoolItem = Koc & { verticals: Vertical[] };
type CampaignKocFull = CampaignKoc & { koc: Koc & { verticals: Vertical[] } };

export function KocsTab({
  campaign,
  campaignKocs,
  kocPool,
  verticals,
}: {
  campaign: Campaign;
  campaignKocs: CampaignKocFull[];
  kocPool: KocPoolItem[];
  verticals: Vertical[];
}) {
  const router = useRouter();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterVertical, setFilterVertical] = useState("");
  const [selectedKocIds, setSelectedKocIds] = useState<string[]>([]);
  const [working, setWorking] = useState(false);

  const inCampaignIds = useMemo(
    () => new Set(campaignKocs.map((c) => c.koc_id)),
    [campaignKocs],
  );
  const available = kocPool.filter((k) => !inCampaignIds.has(k.id));
  const filteredAvailable = useMemo(() => {
    return available.filter((k) => {
      if (search && !k.name.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterVertical && !k.verticals.some((v) => v.id === filterVertical)) return false;
      return true;
    });
  }, [available, search, filterVertical]);

  async function addKocs() {
    if (selectedKocIds.length === 0) return;
    setWorking(true);
    const res = await fetch(`/api/admin/campaigns/${campaign.id}/kocs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ koc_ids: selectedKocIds }),
    });
    setWorking(false);
    if (!res.ok) {
      toast({ title: "Lỗi thêm KOC", variant: "destructive" });
      return;
    }
    toast({ title: `Đã thêm ${selectedKocIds.length} KOC` });
    setSelectedKocIds([]);
    setPickerOpen(false);
    router.refresh();
  }

  async function removeKoc(ck: CampaignKocFull) {
    if (!confirm(`Xoá ${ck.koc.name} khỏi campaign?`)) return;
    const res = await fetch(`/api/admin/campaigns/${campaign.id}/kocs?id=${ck.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast({ title: "Lỗi xoá", variant: "destructive" });
      return;
    }
    toast({ title: "Đã xoá" });
    router.refresh();
  }

  async function updateVideoRequired(ck: CampaignKocFull, value: number) {
    const res = await fetch(`/api/admin/campaigns/${campaign.id}/kocs`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ck.id, video_required: value }),
    });
    if (!res.ok) toast({ title: "Lỗi cập nhật", variant: "destructive" });
    else router.refresh();
  }

  async function applyAllVideoRequired(value: number) {
    const res = await fetch(`/api/admin/campaigns/${campaign.id}/kocs/bulk-video-required`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ value }),
    });
    if (res.ok) {
      toast({ title: `Đã đặt ${value} video cho tất cả KOC` });
      router.refresh();
    }
  }

  async function copyClientLink() {
    const url = appUrl(`/c/${campaign.client_token}`);
    await navigator.clipboard.writeText(url);
    toast({ title: "Đã copy link client", description: url });
  }

  async function sendClientReviewEmail() {
    const res = await fetch(`/api/admin/campaigns/${campaign.id}/send-client-review`, { method: "POST" });
    if (res.ok) {
      toast({ title: "Đã trigger email cho client", description: "(stub — xem console)" });
      router.refresh();
    } else toast({ title: "Lỗi gửi email", variant: "destructive" });
  }

  async function sendKocAddressForms() {
    const res = await fetch(`/api/admin/campaigns/${campaign.id}/send-koc-address`, { method: "POST" });
    if (res.ok) {
      const j = await res.json();
      toast({ title: `Đã trigger ${j.sent} email cho KOC` });
      router.refresh();
    } else toast({ title: "Lỗi gửi email", variant: "destructive" });
  }

  async function markSampleSent(ck: CampaignKocFull) {
    if (!confirm(`Xác nhận đã gửi mẫu cho ${ck.koc.name}?`)) return;
    const res = await fetch(`/api/admin/campaigns/${campaign.id}/kocs`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ck.id, action: "mark_sample_sent" }),
    });
    if (res.ok) {
      toast({ title: "Đã đánh dấu gửi mẫu" });
      router.refresh();
    }
  }

  async function copyKocLink(ck: CampaignKocFull) {
    const url = appUrl(`/k/${ck.koc_token}`);
    await navigator.clipboard.writeText(url);
    toast({ title: `Đã copy link cho ${ck.koc.name}`, description: url });
  }

  const approvedNoAddress = campaignKocs.filter((c) => c.status === "approved").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
          <DialogTrigger asChild>
            <Button><UserPlus className="h-4 w-4" /> Thêm KOC từ pool</Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Chọn KOC để thêm vào campaign</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-3 gap-2">
              <Input
                placeholder="Tìm tên..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="col-span-2"
              />
              <select
                className="border rounded-md h-10 px-2 text-sm"
                value={filterVertical}
                onChange={(e) => setFilterVertical(e.target.value)}
              >
                <option value="">Mọi vertical</option>
                {verticals.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>
            <div className="max-h-96 overflow-y-auto border rounded-md">
              {filteredAvailable.length === 0 ? (
                <div className="text-sm text-muted-foreground p-6 text-center">Không còn KOC để thêm.</div>
              ) : (
                <table className="w-full text-sm">
                  <tbody>
                    {filteredAvailable.map((k) => {
                      const checked = selectedKocIds.includes(k.id);
                      return (
                        <tr key={k.id} className="border-b last:border-0">
                          <td className="px-3 py-2 w-10">
                            <Checkbox
                              checked={checked}
                              onCheckedChange={(v) => {
                                setSelectedKocIds((prev) =>
                                  v ? [...prev, k.id] : prev.filter((id) => id !== k.id),
                                );
                              }}
                            />
                          </td>
                          <td className="px-3 py-2">
                            <div className="font-medium">{k.name}</div>
                            <div className="text-xs text-muted-foreground">{k.city || "—"}</div>
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex gap-1 flex-wrap">
                              {k.verticals.map((v) => <VerticalBadge key={v.id} v={v} />)}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
            <DialogFooter>
              <div className="text-sm text-muted-foreground mr-auto">Đã chọn: {selectedKocIds.length}</div>
              <Button variant="outline" onClick={() => setPickerOpen(false)}>Huỷ</Button>
              <Button onClick={addKocs} disabled={selectedKocIds.length === 0 || working}>
                <Plus className="h-4 w-4" /> Thêm vào campaign
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <BulkVideoButton onApply={applyAllVideoRequired} default_={campaign.default_video_count} />

        <div className="flex-1" />

        <Button variant="outline" onClick={copyClientLink}>
          <LinkIcon className="h-4 w-4" /> Copy link client
        </Button>
        <Button onClick={sendClientReviewEmail}>
          <Mail className="h-4 w-4" /> Gửi client duyệt
        </Button>
        {approvedNoAddress > 0 && (
          <Button onClick={sendKocAddressForms} variant="success">
            <Mail className="h-4 w-4" /> Gửi form địa chỉ ({approvedNoAddress})
          </Button>
        )}
      </div>

      {campaignKocs.length === 0 ? (
        <div className="text-sm text-muted-foreground py-10 text-center">
          Chưa có KOC nào trong campaign. Bấm "Thêm KOC từ pool" để bắt đầu.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground border-b">
              <tr>
                <th className="py-2 pr-4 font-medium">KOC</th>
                <th className="py-2 pr-4 font-medium">Trạng thái</th>
                <th className="py-2 pr-4 font-medium">Video</th>
                <th className="py-2 pr-4 font-medium">Địa chỉ</th>
                <th className="py-2 pr-4 font-medium w-48">Hành động</th>
              </tr>
            </thead>
            <tbody>
              {campaignKocs.map((ck) => {
                const submitted = (ck.video_submissions ?? []).filter(
                  (v) => v.review_status !== "rejected",
                ).length;
                return (
                  <tr key={ck.id} className="border-b last:border-0">
                    <td className="py-3 pr-4">
                      <div className="font-medium">{ck.koc.name}</div>
                      <div className="flex gap-1 mt-1 flex-wrap">
                        {ck.koc.verticals.map((v) => <VerticalBadge key={v.id} v={v} />)}
                      </div>
                    </td>
                    <td className="py-3 pr-4"><StatusBadge status={ck.status} /></td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min={1}
                          defaultValue={ck.video_required}
                          className="w-16 h-8"
                          onBlur={(e) => {
                            const v = Number(e.target.value);
                            if (v && v !== ck.video_required) updateVideoRequired(ck, v);
                          }}
                        />
                        <span className="text-xs text-muted-foreground">
                          {submitted}/{ck.video_required}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-xs max-w-[240px] truncate">
                      {ck.shipping_address || "—"}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex gap-1 flex-wrap">
                        <Button size="sm" variant="ghost" onClick={() => copyKocLink(ck)} title="Copy link KOC">
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                        {ck.status === "address_submitted" && (
                          <Button size="sm" variant="outline" onClick={() => markSampleSent(ck)}>
                            <Package className="h-3.5 w-3.5" /> Gửi mẫu
                          </Button>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => removeKoc(ck)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function BulkVideoButton({ onApply, default_ }: { onApply: (v: number) => void; default_: number }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(default_);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Đặt số video cho tất cả</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Đặt số video cho tất cả KOC</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <Label>Số video</Label>
          <Input type="number" min={1} value={value} onChange={(e) => setValue(Number(e.target.value))} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Huỷ</Button>
          <Button onClick={() => { onApply(value); setOpen(false); }}>Áp dụng</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";

export function NewCampaignForm({ clients }: { clients: { id: string; company: string }[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [clientId, setClientId] = useState("");
  const [description, setDescription] = useState("");
  const [videoCount, setVideoCount] = useState(1);
  const [deadline, setDeadline] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !clientId) {
      toast({ title: "Thiếu thông tin", variant: "destructive" });
      return;
    }
    setSaving(true);
    const res = await fetch("/api/admin/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        client_id: clientId,
        description,
        default_video_count: videoCount,
        deadline: deadline || null,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      toast({ title: "Lỗi tạo campaign", variant: "destructive" });
      return;
    }
    const c = await res.json();
    router.push(`/admin/campaigns/${c.id}`);
  }

  if (clients.length === 0) {
    return (
      <div className="text-sm text-muted-foreground">
        Chưa có client nào. <Link className="underline" href="/admin/clients">Thêm client</Link> trước.
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1">
        <Label>Tên campaign *</Label>
        <Input value={name} onChange={(e) => setName(e.target.value)} required />
      </div>
      <div className="space-y-1">
        <Label>Client *</Label>
        <Select value={clientId} onValueChange={setClientId}>
          <SelectTrigger><SelectValue placeholder="Chọn client" /></SelectTrigger>
          <SelectContent>
            {clients.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.company}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label>Mô tả</Label>
        <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Số video mặc định / KOC</Label>
          <Input
            type="number"
            min={1}
            value={videoCount}
            onChange={(e) => setVideoCount(Number(e.target.value))}
          />
        </div>
        <div className="space-y-1">
          <Label>Deadline</Label>
          <Input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        </div>
      </div>
      <Button type="submit" disabled={saving}>
        {saving ? "Đang tạo..." : "Tạo campaign"}
      </Button>
    </form>
  );
}

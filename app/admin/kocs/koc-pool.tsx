"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { VerticalBadge } from "@/components/admin/vertical-badge";
import { PlatformIcon } from "@/components/admin/platform-icon";
import type { Channel, Koc, Platform, Vertical } from "@/lib/types";
import { PLATFORMS } from "@/lib/types";

type KocRow = Koc & { verticals: Vertical[]; campaign_count: number };

export function KocPool({
  initial,
  verticals,
}: {
  initial: KocRow[];
  verticals: Vertical[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [filterVertical, setFilterVertical] = useState<string>("");
  const [filterCity, setFilterCity] = useState<string>("");
  const [filterPlatform, setFilterPlatform] = useState<string>("");

  const cities = useMemo(() => {
    const s = new Set<string>();
    initial.forEach((k) => k.city && s.add(k.city));
    return Array.from(s).sort();
  }, [initial]);

  const filtered = useMemo(() => {
    return initial.filter((k) => {
      if (search && !`${k.name} ${k.email ?? ""} ${k.phone ?? ""}`.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      if (filterVertical && !k.verticals.some((v) => v.id === filterVertical)) return false;
      if (filterCity && k.city !== filterCity) return false;
      if (filterPlatform && !(k.channels || []).some((c) => c.platform === filterPlatform)) return false;
      return true;
    });
  }, [initial, search, filterVertical, filterCity, filterPlatform]);

  const [editing, setEditing] = useState<Partial<KocRow> | null>(null);
  const [open, setOpen] = useState(false);

  function startCreate() {
    setEditing({
      name: "",
      phone: "",
      email: "",
      city: "",
      notes: "",
      channels: [],
      address: "",
      verticals: [],
    });
    setOpen(true);
  }
  function startEdit(k: KocRow) {
    setEditing({ ...k, channels: k.channels || [], verticals: k.verticals });
    setOpen(true);
  }

  async function save() {
    if (!editing?.name) {
      toast({ title: "Cần tên KOC", variant: "destructive" });
      return;
    }
    const res = await fetch("/api/admin/kocs", {
      method: editing.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editing.id,
        name: editing.name,
        phone: editing.phone,
        email: editing.email,
        city: editing.city,
        address: editing.address,
        notes: editing.notes,
        channels: editing.channels,
        vertical_ids: (editing.verticals ?? []).map((v) => v.id),
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast({ title: "Lỗi lưu", description: err.error, variant: "destructive" });
      return;
    }
    toast({ title: "Đã lưu KOC" });
    setOpen(false);
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Xoá KOC?")) return;
    const res = await fetch(`/api/admin/kocs?id=${id}`, { method: "DELETE" });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast({ title: "Lỗi xoá", description: err.error, variant: "destructive" });
      return;
    }
    toast({ title: "Đã xoá" });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
        <Input
          placeholder="Tìm tên, email, SĐT..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="md:col-span-2"
        />
        <Select value={filterVertical || "_all"} onValueChange={(v) => setFilterVertical(v === "_all" ? "" : v)}>
          <SelectTrigger><SelectValue placeholder="Vertical" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">Mọi vertical</SelectItem>
            {verticals.map((v) => (
              <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterCity || "_all"} onValueChange={(v) => setFilterCity(v === "_all" ? "" : v)}>
          <SelectTrigger><SelectValue placeholder="Thành phố" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">Mọi tp</SelectItem>
            {cities.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterPlatform || "_all"} onValueChange={(v) => setFilterPlatform(v === "_all" ? "" : v)}>
          <SelectTrigger><SelectValue placeholder="Platform" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="_all">Mọi platform</SelectItem>
            {PLATFORMS.map((p) => (
              <SelectItem key={p} value={p}>{p}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={startCreate}><Plus className="h-4 w-4" /> Thêm KOC</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editing?.id ? "Sửa KOC" : "Thêm KOC"}</DialogTitle>
            </DialogHeader>
            {editing && <KocEditor editing={editing} setEditing={setEditing} verticals={verticals} />}
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Huỷ</Button>
              <Button onClick={save}>Lưu</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {filtered.length === 0 ? (
        <div className="text-sm text-muted-foreground py-8 text-center">Không có KOC nào.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground border-b">
              <tr>
                <th className="py-2 pr-4 font-medium">Tên</th>
                <th className="py-2 pr-4 font-medium">Kênh</th>
                <th className="py-2 pr-4 font-medium">Followers</th>
                <th className="py-2 pr-4 font-medium">Verticals</th>
                <th className="py-2 pr-4 font-medium">Thành phố</th>
                <th className="py-2 pr-4 font-medium">Campaigns</th>
                <th className="py-2 pr-4 font-medium w-20"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((k) => {
                const followers = (k.channels || []).reduce((a, c) => a + (c.followers ?? 0), 0);
                return (
                  <tr key={k.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="py-3 pr-4">
                      <div className="font-medium">{k.name}</div>
                      <div className="text-xs text-muted-foreground">{k.email || k.phone || "—"}</div>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex gap-2 flex-wrap">
                        {(k.channels || []).map((c, i) => (
                          <a
                            key={i}
                            href={c.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs hover:underline"
                            title={c.username}
                          >
                            <PlatformIcon platform={c.platform} className="h-3.5 w-3.5" />
                            <span>{c.username || c.platform}</span>
                          </a>
                        ))}
                        {(!k.channels || k.channels.length === 0) && <span className="text-xs text-muted-foreground">—</span>}
                      </div>
                    </td>
                    <td className="py-3 pr-4">{followers ? followers.toLocaleString("vi-VN") : "—"}</td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap gap-1">
                        {k.verticals.map((v) => <VerticalBadge key={v.id} v={v} />)}
                      </div>
                    </td>
                    <td className="py-3 pr-4">{k.city || "—"}</td>
                    <td className="py-3 pr-4">{k.campaign_count}</td>
                    <td className="py-3 pr-4">
                      <div className="flex gap-1 justify-end">
                        <Button size="icon" variant="ghost" onClick={() => startEdit(k)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => remove(k.id)}>
                          <Trash2 className="h-4 w-4" />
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

function KocEditor({
  editing,
  setEditing,
  verticals,
}: {
  editing: Partial<KocRow>;
  setEditing: (k: Partial<KocRow>) => void;
  verticals: Vertical[];
}) {
  const channels: Channel[] = editing.channels ?? [];
  function updateChannel(i: number, patch: Partial<Channel>) {
    const next = [...channels];
    next[i] = { ...next[i], ...patch };
    setEditing({ ...editing, channels: next });
  }
  function addChannel() {
    setEditing({
      ...editing,
      channels: [...channels, { platform: "tiktok", url: "", username: "", followers: 0 }],
    });
  }
  function removeChannel(i: number) {
    setEditing({ ...editing, channels: channels.filter((_, idx) => idx !== i) });
  }

  const selectedVerticals = editing.verticals ?? [];
  function toggleVertical(v: Vertical) {
    const has = selectedVerticals.some((sv) => sv.id === v.id);
    setEditing({
      ...editing,
      verticals: has ? selectedVerticals.filter((sv) => sv.id !== v.id) : [...selectedVerticals, v],
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Tên *</Label>
          <Input value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
        </div>
        <div className="space-y-1">
          <Label>Thành phố</Label>
          <Input value={editing.city ?? ""} onChange={(e) => setEditing({ ...editing, city: e.target.value })} />
        </div>
        <div className="space-y-1">
          <Label>Email</Label>
          <Input type="email" value={editing.email ?? ""} onChange={(e) => setEditing({ ...editing, email: e.target.value })} />
        </div>
        <div className="space-y-1">
          <Label>SĐT</Label>
          <Input value={editing.phone ?? ""} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} />
        </div>
      </div>
      <div className="space-y-1">
        <Label>Địa chỉ mặc định</Label>
        <Input value={editing.address ?? ""} onChange={(e) => setEditing({ ...editing, address: e.target.value })} />
      </div>
      <div className="space-y-1">
        <Label>Ghi chú</Label>
        <Textarea value={editing.notes ?? ""} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Kênh</Label>
          <Button type="button" size="sm" variant="outline" onClick={addChannel}>
            <Plus className="h-3 w-3" /> Thêm kênh
          </Button>
        </div>
        {channels.length === 0 && (
          <div className="text-xs text-muted-foreground">Chưa có kênh nào.</div>
        )}
        {channels.map((c, i) => (
          <div key={i} className="grid grid-cols-12 gap-2 items-end">
            <div className="col-span-3 space-y-1">
              <Label className="text-xs">Platform</Label>
              <Select value={c.platform} onValueChange={(v) => updateChannel(i, { platform: v as Platform })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PLATFORMS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-3 space-y-1">
              <Label className="text-xs">Username</Label>
              <Input value={c.username ?? ""} onChange={(e) => updateChannel(i, { username: e.target.value })} />
            </div>
            <div className="col-span-4 space-y-1">
              <Label className="text-xs">URL</Label>
              <Input value={c.url} onChange={(e) => updateChannel(i, { url: e.target.value })} />
            </div>
            <div className="col-span-1 space-y-1">
              <Label className="text-xs">Fol</Label>
              <Input
                type="number"
                value={c.followers ?? 0}
                onChange={(e) => updateChannel(i, { followers: Number(e.target.value) })}
              />
            </div>
            <div className="col-span-1">
              <Button type="button" size="icon" variant="ghost" onClick={() => removeChannel(i)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Label>Verticals</Label>
        <div className="flex flex-wrap gap-2">
          {verticals.map((v) => {
            const selected = selectedVerticals.some((sv) => sv.id === v.id);
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => toggleVertical(v)}
                className="cursor-pointer"
              >
                <Badge
                  style={{
                    background: selected ? v.color ?? "#374151" : "transparent",
                    color: selected ? "white" : v.color ?? "#374151",
                    borderColor: v.color ?? "#374151",
                  }}
                  className="border"
                >
                  {v.name}
                </Badge>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

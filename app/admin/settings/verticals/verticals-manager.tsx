"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/use-toast";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { Vertical } from "@/lib/types";

const COLOR_PRESETS = [
  "#0F6E56", "#993556", "#D85A30", "#534AB7",
  "#185FA5", "#D4537E", "#BA7517", "#639922",
  "#374151", "#7C2D12", "#A21CAF", "#0E7490",
];

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function VerticalsManager({
  initial,
  counts,
}: {
  initial: Vertical[];
  counts: Record<string, number>;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<Partial<Vertical> | null>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  function startCreate() {
    setEditing({ name: "", slug: "", color: COLOR_PRESETS[0] });
    setOpen(true);
  }
  function startEdit(v: Vertical) {
    setEditing(v);
    setOpen(true);
  }

  async function save() {
    if (!editing) return;
    if (!editing.name) {
      toast({ title: "Thiếu tên tag", variant: "destructive" });
      return;
    }
    const payload = {
      ...editing,
      slug: editing.slug || slugify(editing.name),
    };
    setSaving(true);
    const res = await fetch("/api/admin/verticals", {
      method: editing.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast({ title: "Lỗi lưu", description: err.error, variant: "destructive" });
      return;
    }
    toast({ title: "Đã lưu" });
    setOpen(false);
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Xoá tag này? KOC đang dùng tag sẽ bị gỡ.")) return;
    const res = await fetch(`/api/admin/verticals?id=${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast({ title: "Lỗi xoá", variant: "destructive" });
      return;
    }
    toast({ title: "Đã xoá" });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={startCreate}><Plus className="h-4 w-4" /> Thêm tag</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing?.id ? "Sửa tag" : "Thêm tag"}</DialogTitle>
            </DialogHeader>
            {editing && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label>Tên *</Label>
                  <Input
                    value={editing.name ?? ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        name: e.target.value,
                        slug: editing.id ? editing.slug : slugify(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Slug</Label>
                  <Input
                    value={editing.slug ?? ""}
                    onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Màu badge</Label>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_PRESETS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setEditing({ ...editing, color: c })}
                        className={`h-7 w-7 rounded-full border-2 ${
                          editing.color === c ? "border-foreground" : "border-transparent"
                        }`}
                        style={{ background: c }}
                      />
                    ))}
                    <Input
                      type="color"
                      value={editing.color ?? "#000000"}
                      onChange={(e) => setEditing({ ...editing, color: e.target.value })}
                      className="h-7 w-12 p-1"
                    />
                  </div>
                </div>
                <div>
                  <Badge style={{ background: editing.color ?? "#000", color: "white", borderColor: "transparent" }}>
                    {editing.name || "Preview"}
                  </Badge>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Huỷ</Button>
              <Button onClick={save} disabled={saving}>{saving ? "Đang lưu..." : "Lưu"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {initial.length === 0 ? (
        <div className="text-sm text-muted-foreground py-8 text-center">Chưa có tag nào.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground border-b">
              <tr>
                <th className="py-2 pr-4 font-medium">Tên</th>
                <th className="py-2 pr-4 font-medium">Slug</th>
                <th className="py-2 pr-4 font-medium">Badge</th>
                <th className="py-2 pr-4 font-medium">Số KOC</th>
                <th className="py-2 pr-4 font-medium w-20"></th>
              </tr>
            </thead>
            <tbody>
              {initial.map((v) => (
                <tr key={v.id} className="border-b last:border-0">
                  <td className="py-3 pr-4 font-medium">{v.name}</td>
                  <td className="py-3 pr-4 font-mono text-xs text-muted-foreground">{v.slug}</td>
                  <td className="py-3 pr-4">
                    <Badge
                      style={{
                        background: v.color ?? "#000",
                        color: "white",
                        borderColor: "transparent",
                      }}
                    >
                      {v.name}
                    </Badge>
                  </td>
                  <td className="py-3 pr-4">{counts[v.id] ?? 0}</td>
                  <td className="py-3 pr-4">
                    <div className="flex gap-1 justify-end">
                      <Button size="icon" variant="ghost" onClick={() => startEdit(v)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => remove(v.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

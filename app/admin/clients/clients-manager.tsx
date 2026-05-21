"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import type { Client } from "@/lib/types";

export function ClientsManager({ initial }: { initial: Client[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Partial<Client> | null>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  function startCreate() {
    setEditing({ company: "", contact_name: "", email: "", phone: "" });
    setOpen(true);
  }
  function startEdit(c: Client) {
    setEditing(c);
    setOpen(true);
  }

  async function save() {
    if (!editing) return;
    if (!editing.company || !editing.contact_name || !editing.email) {
      toast({ title: "Thiếu thông tin bắt buộc", variant: "destructive" });
      return;
    }
    setSaving(true);
    const res = await fetch("/api/admin/clients", {
      method: editing.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    setSaving(false);
    if (!res.ok) {
      toast({ title: "Lỗi lưu client", variant: "destructive" });
      return;
    }
    toast({ title: "Đã lưu" });
    setOpen(false);
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Xoá client này?")) return;
    const res = await fetch(`/api/admin/clients?id=${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast({ title: "Lỗi xoá client", variant: "destructive" });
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
            <Button onClick={startCreate}><Plus className="h-4 w-4" /> Thêm client</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing?.id ? "Sửa client" : "Thêm client"}</DialogTitle>
            </DialogHeader>
            {editing && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label>Tên công ty *</Label>
                  <Input
                    value={editing.company ?? ""}
                    onChange={(e) => setEditing({ ...editing, company: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Người liên hệ *</Label>
                  <Input
                    value={editing.contact_name ?? ""}
                    onChange={(e) => setEditing({ ...editing, contact_name: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Email *</Label>
                  <Input
                    type="email"
                    value={editing.email ?? ""}
                    onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>SĐT</Label>
                  <Input
                    value={editing.phone ?? ""}
                    onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                  />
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
        <div className="text-sm text-muted-foreground py-8 text-center">Chưa có client nào.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground border-b">
              <tr>
                <th className="py-2 pr-4 font-medium">Công ty</th>
                <th className="py-2 pr-4 font-medium">Liên hệ</th>
                <th className="py-2 pr-4 font-medium">Email</th>
                <th className="py-2 pr-4 font-medium">SĐT</th>
                <th className="py-2 pr-4 font-medium w-20"></th>
              </tr>
            </thead>
            <tbody>
              {initial.map((c) => (
                <tr key={c.id} className="border-b last:border-0">
                  <td className="py-3 pr-4 font-medium">{c.company}</td>
                  <td className="py-3 pr-4">{c.contact_name}</td>
                  <td className="py-3 pr-4">{c.email}</td>
                  <td className="py-3 pr-4">{c.phone || "—"}</td>
                  <td className="py-3 pr-4">
                    <div className="flex gap-1 justify-end">
                      <Button size="icon" variant="ghost" onClick={() => startEdit(c)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => remove(c.id)}>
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

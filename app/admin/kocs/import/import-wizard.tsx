"use client";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import { Download, FileText, ArrowRight, ArrowLeft, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Vertical } from "@/lib/types";

type Row = Record<string, string>;
type ExistingKoc = { id: string; name: string; email: string | null; phone: string | null };

const FIELDS = [
  { key: "name", label: "Tên KOC *", required: true },
  { key: "phone", label: "SĐT" },
  { key: "email", label: "Email" },
  { key: "city", label: "Thành phố" },
  { key: "address", label: "Địa chỉ" },
  { key: "notes", label: "Ghi chú" },
  { key: "tiktok_url", label: "Link TikTok" },
  { key: "youtube_url", label: "Link YouTube" },
  { key: "instagram_url", label: "Link Instagram" },
  { key: "facebook_url", label: "Link Facebook" },
  { key: "followers", label: "Followers" },
  { key: "vertical", label: "Vertical / Ngành" },
] as const;

type Mapping = Record<string, string>; // file column -> field key

function autoMap(columns: string[]): Mapping {
  const m: Mapping = {};
  for (const col of columns) {
    const c = col.toLowerCase().trim();
    if (/(tên|name|ho ten|fullname)/.test(c) && !m[col]) m[col] = "name";
    else if (/(sđt|sdt|phone|điện thoại|dien thoai|mobile)/.test(c)) m[col] = "phone";
    else if (/email|mail/.test(c)) m[col] = "email";
    else if (/(thành phố|thanh pho|city|tỉnh|tinh)/.test(c)) m[col] = "city";
    else if (/(địa chỉ|dia chi|address)/.test(c)) m[col] = "address";
    else if (/(ghi chú|ghi chu|note|notes)/.test(c)) m[col] = "notes";
    else if (/tiktok/.test(c)) m[col] = "tiktok_url";
    else if (/youtube|yt/.test(c)) m[col] = "youtube_url";
    else if (/instagram|ig/.test(c)) m[col] = "instagram_url";
    else if (/facebook|fb/.test(c)) m[col] = "facebook_url";
    else if (/follower|sub/.test(c)) m[col] = "followers";
    else if (/(vertical|ngành|nganh|tag)/.test(c)) m[col] = "vertical";
  }
  return m;
}

export function ImportWizard({
  verticals,
  existing,
}: {
  verticals: Vertical[];
  existing: ExistingKoc[];
}) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [columns, setColumns] = useState<string[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [mapping, setMapping] = useState<Mapping>({});
  const [bulkVerticalIds, setBulkVerticalIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ inserted: number; updated: number; skipped: number; errors: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(f: File) {
    const ext = f.name.toLowerCase().split(".").pop();
    if (ext === "csv") {
      const text = await f.text();
      const parsed = Papa.parse<Row>(text, { header: true, skipEmptyLines: true });
      ingest(parsed.meta.fields ?? [], parsed.data);
    } else if (ext === "xlsx" || ext === "xls") {
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json<Row>(ws, { defval: "", raw: false });
      const cols = json.length ? Object.keys(json[0]) : [];
      ingest(cols, json);
    } else {
      toast({ title: "Định dạng không hỗ trợ", description: "Chỉ CSV/XLSX/XLS", variant: "destructive" });
    }
  }

  function ingest(cols: string[], data: Row[]) {
    const cleanCols = cols.filter(Boolean);
    setColumns(cleanCols);
    setRows(data);
    setMapping(autoMap(cleanCols));
    setStep(2);
  }

  const mapped = useMemo(() => {
    return rows.map((r) => {
      const out: Record<string, string> = {};
      for (const [col, field] of Object.entries(mapping)) {
        if (!field || field === "_skip") continue;
        if (r[col]) out[field] = String(r[col]).trim();
      }
      return out;
    });
  }, [rows, mapping]);

  const validated = useMemo(() => {
    const seenInFile = new Set<string>();
    return mapped.map((r, idx) => {
      const errors: string[] = [];
      if (!r.name) errors.push("Thiếu tên");
      if (r.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r.email)) errors.push("Email sai");
      const key = (r.email || r.phone || "").toLowerCase();
      const dupInFile = key && seenInFile.has(key);
      if (key) seenInFile.add(key);

      const matchExisting = existing.find(
        (e) =>
          (r.email && e.email && e.email.toLowerCase() === r.email.toLowerCase()) ||
          (r.phone && e.phone && e.phone === r.phone),
      );

      return {
        idx,
        row: r,
        errors,
        dupInFile,
        existing: matchExisting ?? null,
      };
    });
  }, [mapped, existing]);

  const validCount = validated.filter((v) => v.errors.length === 0 && !v.dupInFile).length;
  const dupExistCount = validated.filter((v) => v.existing).length;
  const errorCount = validated.filter((v) => v.errors.length > 0).length;

  const [dupAction, setDupAction] = useState<"update" | "skip">("update");

  async function submit() {
    setSubmitting(true);
    const payload = validated
      .filter((v) => v.errors.length === 0 && !v.dupInFile)
      .map((v) => ({
        ...v.row,
        existing_id: v.existing?.id,
        dup_action: v.existing ? dupAction : "insert",
      }));
    const res = await fetch("/api/admin/kocs/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows: payload, bulk_vertical_ids: bulkVerticalIds }),
    });
    setSubmitting(false);
    if (!res.ok) {
      toast({ title: "Lỗi import", variant: "destructive" });
      return;
    }
    const r = await res.json();
    setResult(r);
    setStep(4);
  }

  function downloadTemplate() {
    const header = [
      "Tên", "SĐT", "Email", "Thành phố", "Địa chỉ",
      "Link TikTok", "Link YouTube", "Link Instagram", "Link Facebook",
      "Followers", "Vertical", "Ghi chú",
    ];
    const sample = [
      "Nguyễn Văn A", "0912345678", "a@example.com", "Hà Nội", "Số 1, Hai Bà Trưng",
      "https://tiktok.com/@a", "", "", "",
      "50000", "Beauty", "",
    ];
    const csv = [header.join(","), sample.join(",")].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "koc-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <Stepper step={step} />

      {step === 1 && (
        <div className="space-y-4">
          <div
            className="border-2 border-dashed rounded-lg p-10 text-center cursor-pointer hover:bg-muted/30"
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files[0];
              if (f) handleFile(f);
            }}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileRef.current?.click()}
          >
            <FileText className="h-10 w-10 mx-auto text-muted-foreground" />
            <div className="mt-2 font-medium">Kéo thả file vào đây hoặc click để chọn</div>
            <div className="text-xs text-muted-foreground mt-1">CSV, XLSX, XLS</div>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
          </div>
          <div className="flex justify-center">
            <Button variant="outline" onClick={downloadTemplate}>
              <Download className="h-4 w-4" /> Tải template mẫu (CSV)
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="text-sm text-muted-foreground">
            Đã đọc {rows.length} dòng. Map cột file vào field hệ thống.
          </div>
          <div className="overflow-x-auto border rounded-md">
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">Cột trong file</th>
                  <th className="px-3 py-2 text-left font-medium">Map vào field</th>
                  <th className="px-3 py-2 text-left font-medium">Preview</th>
                </tr>
              </thead>
              <tbody>
                {columns.map((c) => (
                  <tr key={c} className="border-t">
                    <td className="px-3 py-2 font-medium">{c}</td>
                    <td className="px-3 py-2">
                      <Select
                        value={mapping[c] || "_skip"}
                        onValueChange={(v) => setMapping({ ...mapping, [c]: v })}
                      >
                        <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="_skip">— Bỏ qua —</SelectItem>
                          {FIELDS.map((f) => (
                            <SelectItem key={f.key} value={f.key}>{f.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-3 py-2 text-xs text-muted-foreground">
                      {rows.slice(0, 3).map((r) => r[c]).filter(Boolean).join(" | ") || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2">
            <Label>Gắn vertical cho TOÀN BỘ KOC vừa import (optional)</Label>
            <div className="flex flex-wrap gap-2">
              {verticals.map((v) => {
                const sel = bulkVerticalIds.includes(v.id);
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() =>
                      setBulkVerticalIds(
                        sel ? bulkVerticalIds.filter((id) => id !== v.id) : [...bulkVerticalIds, v.id],
                      )
                    }
                  >
                    <Badge
                      style={{
                        background: sel ? v.color ?? "#374151" : "transparent",
                        color: sel ? "white" : v.color ?? "#374151",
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

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(1)}><ArrowLeft className="h-4 w-4" /> Quay lại</Button>
            <Button onClick={() => setStep(3)} disabled={!Object.values(mapping).includes("name")}>
              Review <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div className="flex gap-3 flex-wrap text-sm">
            <Badge variant="secondary">Tổng: {validated.length}</Badge>
            <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 border">Hợp lệ: {validCount}</Badge>
            <Badge className="bg-amber-100 text-amber-800 border-amber-200 border">Trùng KOC cũ: {dupExistCount}</Badge>
            <Badge className="bg-red-100 text-red-800 border-red-200 border">Lỗi: {errorCount}</Badge>
          </div>

          {dupExistCount > 0 && (
            <div className="border rounded-md p-3 bg-amber-50 flex items-center gap-3">
              <AlertTriangle className="h-4 w-4 text-amber-700" />
              <div className="text-sm flex-1">Có {dupExistCount} KOC đã tồn tại (match email/SĐT). Xử lý:</div>
              <Select value={dupAction} onValueChange={(v) => setDupAction(v as any)}>
                <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="update">Cập nhật thông tin</SelectItem>
                  <SelectItem value="skip">Bỏ qua</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="overflow-x-auto border rounded-md max-h-[480px]">
            <table className="w-full text-xs">
              <thead className="bg-muted/40 sticky top-0">
                <tr>
                  <th className="px-2 py-1.5 text-left">#</th>
                  <th className="px-2 py-1.5 text-left">Status</th>
                  <th className="px-2 py-1.5 text-left">Tên</th>
                  <th className="px-2 py-1.5 text-left">Email</th>
                  <th className="px-2 py-1.5 text-left">SĐT</th>
                  <th className="px-2 py-1.5 text-left">Thành phố</th>
                  <th className="px-2 py-1.5 text-left">Kênh</th>
                  <th className="px-2 py-1.5 text-left">Vertical</th>
                  <th className="px-2 py-1.5 text-left">Lỗi</th>
                </tr>
              </thead>
              <tbody>
                {validated.map((v) => {
                  const bg = v.errors.length
                    ? "bg-red-50"
                    : v.dupInFile
                      ? "bg-amber-50"
                      : v.existing
                        ? "bg-blue-50"
                        : "";
                  return (
                    <tr key={v.idx} className={`border-t ${bg}`}>
                      <td className="px-2 py-1.5">{v.idx + 1}</td>
                      <td className="px-2 py-1.5">
                        {v.errors.length ? "Lỗi" : v.dupInFile ? "Trùng file" : v.existing ? "Đã có" : "Mới"}
                      </td>
                      <td className="px-2 py-1.5">{v.row.name}</td>
                      <td className="px-2 py-1.5">{v.row.email}</td>
                      <td className="px-2 py-1.5">{v.row.phone}</td>
                      <td className="px-2 py-1.5">{v.row.city}</td>
                      <td className="px-2 py-1.5">
                        {["tiktok_url", "youtube_url", "instagram_url", "facebook_url"]
                          .filter((k) => v.row[k])
                          .map((k) => k.replace("_url", ""))
                          .join(", ") || "—"}
                      </td>
                      <td className="px-2 py-1.5">{v.row.vertical || "—"}</td>
                      <td className="px-2 py-1.5 text-red-700">{v.errors.join("; ")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(2)}><ArrowLeft className="h-4 w-4" /> Sửa mapping</Button>
            <Button onClick={submit} disabled={submitting || validCount === 0}>
              {submitting ? "Đang import..." : `Import ${validCount} KOC`}
            </Button>
          </div>
        </div>
      )}

      {step === 4 && result && (
        <div className="space-y-4 text-center py-8">
          <CheckCircle2 className="h-12 w-12 mx-auto text-emerald-600" />
          <div className="text-lg font-semibold">Import hoàn tất</div>
          <div className="flex gap-4 justify-center text-sm">
            <Badge variant="secondary">Thêm mới: {result.inserted}</Badge>
            <Badge variant="secondary">Cập nhật: {result.updated}</Badge>
            <Badge variant="secondary">Bỏ qua: {result.skipped}</Badge>
            {result.errors > 0 && (
              <Badge className="bg-red-100 text-red-800 border-red-200 border">Lỗi: {result.errors}</Badge>
            )}
          </div>
          <div className="flex gap-2 justify-center">
            <Button onClick={() => router.push("/admin/kocs")}>Về KOC pool</Button>
            <Button
              variant="outline"
              onClick={() => {
                setStep(1);
                setRows([]);
                setColumns([]);
                setMapping({});
                setResult(null);
                setBulkVerticalIds([]);
              }}
            >
              Import thêm
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Stepper({ step }: { step: number }) {
  const items = ["Upload", "Mapping", "Review", "Hoàn tất"];
  return (
    <div className="flex items-center gap-2 text-sm">
      {items.map((label, i) => {
        const n = i + 1;
        const active = step === n;
        const done = step > n;
        return (
          <div key={label} className="flex items-center gap-2">
            <div
              className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-semibold border ${
                active
                  ? "bg-primary text-primary-foreground border-primary"
                  : done
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {n}
            </div>
            <span className={active ? "font-medium" : "text-muted-foreground"}>{label}</span>
            {n < items.length && <div className="w-8 h-px bg-border" />}
          </div>
        );
      })}
    </div>
  );
}

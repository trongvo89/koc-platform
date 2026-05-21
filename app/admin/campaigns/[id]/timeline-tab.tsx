import type { ActivityLog } from "@/lib/types";
import { formatDate } from "@/lib/utils";

const ACTION_LABELS: Record<string, string> = {
  campaign_created: "Tạo campaign",
  koc_added: "Thêm KOC vào campaign",
  koc_removed: "Xoá KOC khỏi campaign",
  client_review_link_sent: "Gửi link cho client duyệt",
  koc_approved: "Client duyệt KOC",
  koc_rejected: "Client từ chối KOC",
  client_review_completed: "Client hoàn tất duyệt",
  address_form_sent: "Gửi form địa chỉ cho KOC",
  address_submitted: "KOC điền địa chỉ",
  sample_sent: "Đã gửi mẫu",
  sample_received: "KOC xác nhận nhận mẫu",
  sample_issue: "KOC báo lỗi nhận mẫu",
  video_submitted: "KOC nộp video",
  video_approved: "Agency duyệt video",
  video_rejected: "Agency từ chối video",
  koc_completed: "Nghiệm thu KOC",
  video_count_updated: "Cập nhật số video yêu cầu",
};

const ACTOR_COLORS: Record<string, string> = {
  system: "bg-gray-100 text-gray-700",
  admin: "bg-blue-100 text-blue-700",
  client: "bg-purple-100 text-purple-700",
  koc: "bg-emerald-100 text-emerald-700",
};

export function TimelineTab({ activities }: { activities: ActivityLog[] }) {
  if (activities.length === 0) {
    return <div className="text-sm text-muted-foreground py-10 text-center">Chưa có hoạt động.</div>;
  }

  return (
    <ul className="space-y-3">
      {activities.map((a) => (
        <li key={a.id} className="flex gap-3 border-l-2 border-muted pl-4 py-1">
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded ${ACTOR_COLORS[a.actor_type] ?? ""}`}
              >
                {a.actor_type}
              </span>
              <span className="text-sm font-medium">{ACTION_LABELS[a.action] ?? a.action}</span>
            </div>
            {a.metadata && Object.keys(a.metadata as object).length > 0 && (
              <div className="text-xs text-muted-foreground mt-1">
                {Object.entries(a.metadata as Record<string, unknown>)
                  .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
                  .join(" · ")}
              </div>
            )}
            <div className="text-xs text-muted-foreground mt-1">{formatDate(a.created_at)}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}

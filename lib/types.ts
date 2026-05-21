export type Role = "admin" | "staff";

export type CampaignStatus =
  | "draft"
  | "reviewing"
  | "in_progress"
  | "completed"
  | "cancelled";

export type CampaignKocStatus =
  | "pending_approval"
  | "rejected"
  | "approved"
  | "address_submitted"
  | "sample_sent"
  | "sample_received"
  | "sample_issue"
  | "posting"
  | "submitted"
  | "completed";

export type VideoReviewStatus = "pending" | "approved" | "rejected";

export type ActorType = "system" | "admin" | "client" | "koc";

export type Platform = "tiktok" | "youtube" | "instagram" | "facebook";

export interface Channel {
  platform: Platform;
  url: string;
  username?: string;
  followers?: number;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  settings: Record<string, unknown>;
  created_at: string;
}

export interface AppUser {
  id: string;
  org_id: string;
  email: string;
  name: string;
  role: Role;
  created_at: string;
}

export interface Client {
  id: string;
  org_id: string;
  company: string;
  contact_name: string;
  email: string;
  phone: string | null;
  created_at: string;
}

export interface Vertical {
  id: string;
  org_id: string;
  name: string;
  slug: string;
  color: string | null;
  created_at: string;
}

export interface Koc {
  id: string;
  org_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  channels: Channel[];
  avatar_url: string | null;
  address: string | null;
  city: string | null;
  notes: string | null;
  created_at: string;
  verticals?: Vertical[];
}

export interface Campaign {
  id: string;
  org_id: string;
  client_id: string;
  name: string;
  description: string | null;
  status: CampaignStatus;
  default_video_count: number;
  client_token: string;
  deadline: string | null;
  created_at: string;
  client?: Client;
}

export interface CampaignKoc {
  id: string;
  campaign_id: string;
  koc_id: string;
  status: CampaignKocStatus;
  video_required: number;
  koc_token: string;
  shipping_address: string | null;
  approved_at: string | null;
  sample_sent_at: string | null;
  sample_received_at: string | null;
  completed_at: string | null;
  notes: string | null;
  created_at: string;
  koc?: Koc;
  campaign?: Campaign;
  video_submissions?: VideoSubmission[];
}

export interface VideoSubmission {
  id: string;
  campaign_koc_id: string;
  video_url: string;
  platform: string | null;
  review_status: VideoReviewStatus;
  reject_reason: string | null;
  submitted_at: string;
  reviewed_at: string | null;
}

export interface ActivityLog {
  id: string;
  org_id: string;
  campaign_id: string | null;
  campaign_koc_id: string | null;
  actor_type: ActorType;
  action: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export const STATUS_LABELS: Record<CampaignKocStatus, string> = {
  pending_approval: "Chờ duyệt",
  rejected: "Từ chối",
  approved: "Đã duyệt",
  address_submitted: "Đã có địa chỉ",
  sample_sent: "Đã gửi mẫu",
  sample_received: "Đã nhận mẫu",
  sample_issue: "Báo lỗi nhận mẫu",
  posting: "Đang quay",
  submitted: "Đã nộp video",
  completed: "Hoàn thành",
};

export const STATUS_COLORS: Record<CampaignKocStatus, string> = {
  pending_approval: "bg-amber-100 text-amber-800 border-amber-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
  approved: "bg-blue-100 text-blue-800 border-blue-200",
  address_submitted: "bg-indigo-100 text-indigo-800 border-indigo-200",
  sample_sent: "bg-purple-100 text-purple-800 border-purple-200",
  sample_received: "bg-cyan-100 text-cyan-800 border-cyan-200",
  sample_issue: "bg-rose-100 text-rose-800 border-rose-200",
  posting: "bg-orange-100 text-orange-800 border-orange-200",
  submitted: "bg-teal-100 text-teal-800 border-teal-200",
  completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, string> = {
  draft: "Nháp",
  reviewing: "Đang duyệt KOC",
  in_progress: "Đang chạy",
  completed: "Hoàn thành",
  cancelled: "Đã huỷ",
};

export const PLATFORMS: Platform[] = ["tiktok", "youtube", "instagram", "facebook"];

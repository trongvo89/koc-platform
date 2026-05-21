# KOC Booking Platform — MVP

Web platform để agency quản lý chu trình booking KOC: từ pool KOC → tạo campaign → client duyệt → KOC điền địa chỉ → gửi mẫu → nộp video → nghiệm thu.

## Tech stack

- Next.js 14 (App Router) · TypeScript · Tailwind · shadcn-style UI
- Supabase (Postgres + Auth)
- Email: stubbed (`lib/email.ts`) — log ra console, swap với Resend khi sẵn sàng

## Setup

### 1. Cài deps

```bash
npm install
```

### 2. Env

```bash
cp .env.local.example .env.local
# Điền SUPABASE_SERVICE_ROLE_KEY từ Supabase dashboard (Project Settings → API → service_role)
```

Project Supabase đã tạo sẵn: `uhxztlrngrndsxrbmmbh` (ap-southeast-1). URL và anon key đã có trong `.env.local.example`. Chỉ cần thêm `SUPABASE_SERVICE_ROLE_KEY`.

### 3. Tạo admin user

Vào Supabase dashboard → Authentication → Users → Add user → bật "Auto Confirm User", tạo email/password. Khi login lần đầu, hệ thống tự thêm user vào org `my-agency` với role `admin`.

### 4. Run

```bash
npm run dev
```

Truy cập http://localhost:3000 → login.

## Schema

Migration `supabase/migrations/001_init.sql` đã được apply vào project. Mọi bảng có `org_id` để sẵn sàng multi-tenant.

## Cấu trúc

```
app/
  admin/                 - Dashboard, KOC pool, campaigns, clients, verticals
  c/[token]/             - Client portal (magic link)
  k/[token]/             - KOC portal (magic link)
  api/
    admin/...            - Admin APIs (yêu cầu auth)
    client/[token]/...   - Client portal APIs (auth bằng token)
    koc/[token]/...      - KOC portal APIs (auth bằng token)
lib/
  supabase/              - browser, server, middleware, admin clients
  types.ts, utils.ts, auth.ts, email.ts, portal.ts, activity.ts
components/
  ui/                    - shadcn-style primitives
  admin/                 - admin-specific components
supabase/
  migrations/001_init.sql
```

## State machine

Xem `lib/types.ts` (`CampaignKocStatus`) và `STATUS_LABELS`. Chuyển trạng thái:

```
pending_approval → approved | rejected             (client)
approved         → address_submitted               (koc)
address_submitted→ sample_sent                     (client | admin)
sample_sent      → sample_received | sample_issue  (koc)
sample_received  → posting                         (auto)
posting          → submitted                       (auto khi đủ video)
submitted        → completed | posting             (admin duyệt / từ chối)
```

Mỗi chuyển đổi ghi 1 dòng vào `activity_log`.

## Email

Hiện tại stub — log ra console. Để dùng Resend:
1. Set `RESEND_API_KEY` trong `.env.local`
2. Sửa `lib/email.ts`, thay `console.log` bằng Resend SDK call

## TODO sau MVP

- Reminder KOC đăng video (scheduled, mỗi 3 ngày sau `sample_received`)
- Email gửi client danh sách địa chỉ sau khi all KOC submit address
- Realtime updates trên admin dashboard (Supabase Realtime)
- RLS policies chi tiết (hiện tại bypass bằng service role)
- KOC self-registration
- Onboarding org mới

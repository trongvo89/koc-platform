-- Enable UUID
create extension if not exists "uuid-ossp";

-- Organizations (1 row cho MVP, scale sau)
create table organizations (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text unique not null,
  settings jsonb default '{}',
  created_at timestamptz default now()
);

insert into organizations (name, slug) values ('My Agency', 'my-agency');

-- Users (nhân viên agency)
create table users (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid references organizations(id) not null,
  email text unique not null,
  name text not null,
  role text not null default 'staff' check (role in ('admin', 'staff')),
  created_at timestamptz default now()
);

-- Clients
create table clients (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid references organizations(id) not null,
  company text not null,
  contact_name text not null,
  email text not null,
  phone text,
  created_at timestamptz default now()
);

-- Verticals
create table verticals (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid references organizations(id) not null,
  name text not null,
  slug text not null,
  color text,
  created_at timestamptz default now(),
  unique(org_id, slug)
);

insert into verticals (org_id, name, slug, color)
select o.id, v.name, v.slug, v.color
from organizations o,
(values
  ('Dược sĩ',       'pharmacist',  '#0F6E56'),
  ('Beauty',         'beauty',      '#993556'),
  ('Food & Bev',     'food',        '#D85A30'),
  ('Lifestyle',      'lifestyle',   '#534AB7'),
  ('Tech',           'tech',        '#185FA5'),
  ('Mom & Baby',     'mom-baby',    '#D4537E'),
  ('Fashion',        'fashion',     '#BA7517'),
  ('Fitness',        'fitness',     '#639922')
) as v(name, slug, color)
where o.slug = 'my-agency';

-- KOCs
create table kocs (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid references organizations(id) not null,
  name text not null,
  phone text,
  email text,
  channels jsonb default '[]',
  avatar_url text,
  address text,
  city text,
  notes text,
  created_at timestamptz default now()
);

create table koc_verticals (
  koc_id uuid references kocs(id) on delete cascade not null,
  vertical_id uuid references verticals(id) on delete cascade not null,
  primary key (koc_id, vertical_id)
);

-- Campaigns
create table campaigns (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid references organizations(id) not null,
  client_id uuid references clients(id) not null,
  name text not null,
  description text,
  status text not null default 'draft' check (status in ('draft', 'reviewing', 'in_progress', 'completed', 'cancelled')),
  default_video_count int not null default 1,
  client_token text unique default encode(gen_random_bytes(32), 'hex'),
  deadline timestamptz,
  created_at timestamptz default now()
);

-- Campaign KOCs
create table campaign_kocs (
  id uuid primary key default uuid_generate_v4(),
  campaign_id uuid references campaigns(id) on delete cascade not null,
  koc_id uuid references kocs(id) not null,
  status text not null default 'pending_approval' check (status in (
    'pending_approval',
    'rejected',
    'approved',
    'address_submitted',
    'sample_sent',
    'sample_received',
    'sample_issue',
    'posting',
    'submitted',
    'completed'
  )),
  video_required int not null default 1,
  koc_token text unique default encode(gen_random_bytes(32), 'hex'),
  shipping_address text,
  approved_at timestamptz,
  sample_sent_at timestamptz,
  sample_received_at timestamptz,
  completed_at timestamptz,
  notes text,
  created_at timestamptz default now(),
  unique(campaign_id, koc_id)
);

-- Video submissions
create table video_submissions (
  id uuid primary key default uuid_generate_v4(),
  campaign_koc_id uuid references campaign_kocs(id) on delete cascade not null,
  video_url text not null,
  platform text,
  review_status text not null default 'pending' check (review_status in ('pending', 'approved', 'rejected')),
  reject_reason text,
  submitted_at timestamptz default now(),
  reviewed_at timestamptz
);

-- Activity log
create table activity_log (
  id uuid primary key default uuid_generate_v4(),
  org_id uuid references organizations(id) not null,
  campaign_id uuid references campaigns(id),
  campaign_koc_id uuid references campaign_kocs(id),
  actor_type text not null check (actor_type in ('system', 'admin', 'client', 'koc')),
  action text not null,
  metadata jsonb default '{}',
  created_at timestamptz default now()
);

-- Indexes
create index idx_campaigns_org on campaigns(org_id);
create index idx_campaigns_client_token on campaigns(client_token);
create index idx_campaign_kocs_campaign on campaign_kocs(campaign_id);
create index idx_campaign_kocs_koc_token on campaign_kocs(koc_token);
create index idx_campaign_kocs_status on campaign_kocs(status);
create index idx_video_submissions_ck on video_submissions(campaign_koc_id);
create index idx_kocs_org on kocs(org_id);
create index idx_koc_verticals_koc on koc_verticals(koc_id);
create index idx_koc_verticals_vertical on koc_verticals(vertical_id);
create index idx_activity_log_campaign on activity_log(campaign_id);

-- RLS
alter table organizations enable row level security;
alter table users enable row level security;
alter table clients enable row level security;
alter table verticals enable row level security;
alter table kocs enable row level security;
alter table koc_verticals enable row level security;
alter table campaigns enable row level security;
alter table campaign_kocs enable row level security;
alter table video_submissions enable row level security;
alter table activity_log enable row level security;

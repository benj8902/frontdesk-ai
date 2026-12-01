create table businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  hours text,
  service_area text[] not null default '{}',
  services jsonb not null default '[]',
  not_offered text[] not null default '{}',
  policies text[] not null default '{}',
  owner_email text,
  created_at timestamptz not null default now()
);

create table conversations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  created_at timestamptz not null default now()
);

create table messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create table leads (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  conversation_id uuid references conversations(id) on delete set null,
  name text not null,
  phone text not null,
  address text,
  service text,
  notes text,
  status text not null default 'new' check (status in ('new', 'contacted', 'booked', 'closed')),
  created_at timestamptz not null default now()
);

create index on conversations (business_id, created_at desc);
create index on messages (conversation_id, created_at);
create index on leads (business_id, created_at desc);

alter table businesses enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table leads enable row level security;
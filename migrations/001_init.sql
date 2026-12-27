create table people (
  id uuid primary key,
  name text not null,
  company text,
  role text not null check (role in ('coach', 'salesperson')),
  email text,
  identity_key text unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index people_one_coach on people (role) where role = 'coach';

create table calls (
  id uuid primary key,
  salesperson_id uuid not null references people(id),
  created_at timestamptz not null default now(),
  outcome text not null check (outcome in ('sale', 'next_step', 'neither')),
  prospect_name text,
  note text,
  source_type text not null check (source_type in ('file', 'link')),
  link_url text,
  file_name text,
  file_mime text,
  file_size integer,
  status text not null default 'uploaded' check (status in ('uploaded', 'scored', 'feedback_ready')),
  score text,
  feedback_draft text,
  feedback_released text,
  scored_at timestamptz,
  released_at timestamptz
);

create table call_files (
  call_id uuid primary key references calls(id) on delete cascade,
  bytes bytea not null
);

create table app_secrets (
  name text primary key,
  value text not null,
  created_at timestamptz not null default now()
);

create index calls_created_at_idx on calls (created_at desc);
create index calls_salesperson_created_idx on calls (salesperson_id, created_at desc);
create index people_role_active_idx on people (role, active);

insert into people (id, name, company, role) values
  ('11111111-1111-4111-8111-111111111111', 'Chris Derry', null, 'coach'),
  ('22222222-2222-4222-8222-222222222222', 'Alex Poe', 'Chambr', 'salesperson'),
  ('33333333-3333-4333-8333-333333333333', 'Hadley Handel', 'Deel', 'salesperson');

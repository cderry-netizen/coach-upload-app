alter table people
  add column if not exists password_hash text;

create table if not exists sessions (
  id uuid primary key,
  person_id uuid not null references people(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_person_idx on sessions (person_id);
create index if not exists sessions_expires_idx on sessions (expires_at);

create table if not exists setup_tokens (
  id uuid primary key,
  person_id uuid not null references people(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists setup_tokens_person_idx on setup_tokens (person_id);

update people
   set email = 'cderry@gmail.com'
 where role = 'coach'
   and email is null
   and not exists (
     select 1 from people other
      where lower(other.email) = 'cderry@gmail.com'
   );

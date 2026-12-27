create table if not exists salesperson_habits (
  id uuid primary key,
  person_id uuid not null references people(id),
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists salesperson_habits_person_idx
  on salesperson_habits (person_id, created_at desc);

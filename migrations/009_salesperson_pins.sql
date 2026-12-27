create table if not exists salesperson_pins (
  id uuid primary key,
  person_id uuid not null references people(id),
  call_id uuid not null references calls(id),
  item_text text not null,
  pinned_at timestamptz not null default now(),
  unique (person_id, call_id, item_text)
);

create index if not exists salesperson_pins_person_idx
  on salesperson_pins (person_id, pinned_at desc);

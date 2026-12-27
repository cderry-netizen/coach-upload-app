do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select con.conname
      from pg_constraint con
      join pg_class rel on rel.oid = con.conrelid
     where rel.relname = 'calls'
       and con.contype = 'c'
       and pg_get_constraintdef(con.oid) like '%source_type%'
  loop
    execute format('alter table calls drop constraint %I', constraint_name);
  end loop;
end $$;

alter table calls
  add constraint calls_source_type_check
  check (source_type in ('file', 'link', 'voice'));

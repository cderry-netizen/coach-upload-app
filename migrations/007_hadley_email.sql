-- One-time sign-in email change for Hadley Handel.
-- Updates only that salesperson's email. Leaves identity_key, other people, and scores unchanged.
-- Safe to run again: a row that already has the new email is left as it is.

do $$
declare
  hadley_count integer;
  signed_in_count integer;
  conflict_count integer;
  updated_count integer;
begin
  select count(*) into hadley_count
  from people
  where role = 'salesperson'
    and active = true
    and lower(name) = 'hadley handel';

  if hadley_count > 1 then
    raise exception 'expected one active Hadley Handel salesperson, found %', hadley_count;
  end if;

  select count(*) into conflict_count
  from people
  where lower(email) = 'hmhands16@gmail.com'
    and not (
      role = 'salesperson'
      and active = true
      and lower(name) = 'hadley handel'
    );

  if conflict_count > 0 then
    raise exception 'hmhands16@gmail.com is already used by another person';
  end if;

  select count(*) into signed_in_count
  from people
  where role = 'salesperson'
    and active = true
    and lower(name) = 'hadley handel'
    and lower(email) = 'hadley.handel@deel.com'
    and identity_key is not null;

  if signed_in_count > 0 then
    raise exception 'Hadley Handel has already signed in; email was not changed';
  end if;

  update people
  set email = 'hmhands16@gmail.com'
  where role = 'salesperson'
    and active = true
    and lower(name) = 'hadley handel'
    and identity_key is null
    and lower(email) = 'hadley.handel@deel.com';

  get diagnostics updated_count = row_count;

  if updated_count > 1 then
    raise exception 'refusing to update % Hadley Handel rows', updated_count;
  end if;
end $$;

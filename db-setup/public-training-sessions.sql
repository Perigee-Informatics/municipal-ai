-- AI for ALL page: the training sessions (events) of each package, readable by anyone.
-- Only what the page shows: code, name, organizer, place, dates, public/private, active, package.
-- Applied to the live database on 2026-11-29.
create or replace function public.public_training_sessions()
returns table (code text, name text, organized_by text, address text, event_dates date[], materials_public boolean, is_active boolean, package_key text)
language sql stable security definer set search_path = public as $$
  select e.code, e.name, e.organized_by, e.address, e.event_dates, e.materials_public, e.is_active, p.key
  from public.events e left join public.training_packages p on p.id = e.package_id
  order by (select max(d) from unnest(e.event_dates) d) desc nulls last, e.code
$$;
revoke all on function public.public_training_sessions() from public;
grant execute on function public.public_training_sessions() to anon, authenticated;

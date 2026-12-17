-- Already applied to the live project on 17 Dec 2026. Kept here as a record.

-- Visit details for the admin dashboard (no IP addresses are stored)
alter table public.visitors
  add column if not exists session_id text,
  add column if not exists referrer_host text,
  add column if not exists source text,
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists device text,
  add column if not exists browser text,
  add column if not exists os text,
  add column if not exists language text,
  add column if not exists timezone text,
  add column if not exists duration_seconds integer;

create index if not exists visitors_visited_at_idx on public.visitors (visited_at desc);

create or replace function public.is_admin(user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $function$
begin
  return exists (
    select 1 from public.admin_profiles
    where id = user_id and is_admin = true
  );
end;
$function$;

-- Public visitor count for the footer, without exposing the rows
create or replace function public.get_visitor_count()
returns bigint
language sql
stable
security definer
set search_path = public
as $$ select count(*) from public.visitors $$;
grant execute on function public.get_visitor_count() to anon, authenticated;

-- Time on site: a visit can only update its own row, within 3 hours, capped at 2 hours
create or replace function public.record_visit_duration(p_id uuid, p_session_id text, p_seconds integer)
returns void
language sql
security definer
set search_path = public
as $$
  update public.visitors
     set duration_seconds = greatest(coalesce(duration_seconds, 0), least(p_seconds, 7200))
   where id = p_id
     and session_id = p_session_id
     and p_seconds >= 0
     and visited_at > now() - interval '3 hours';
$$;
grant execute on function public.record_visit_duration(uuid, text, integer) to anon, authenticated;

drop policy if exists "Allow anonymous insert on visitors" on public.visitors;
create policy "Allow anonymous insert on visitors" on public.visitors
  for insert to anon, authenticated
  with check (duration_seconds is null);

-- Only the admin (not any signed-in account) can read or change visits and messages
drop policy if exists "Allow authenticated update on visitors" on public.visitors;
drop policy if exists "Allow authenticated delete on visitors" on public.visitors;
create policy "Admins read visitors" on public.visitors
  for select to authenticated using (public.is_admin(auth.uid()));
create policy "Admins update visitors" on public.visitors
  for update to authenticated using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));
create policy "Admins delete visitors" on public.visitors
  for delete to authenticated using (public.is_admin(auth.uid()));

drop policy if exists "Allow authenticated select on contact_messages" on public.contact_messages;
drop policy if exists "Allow authenticated delete on contact_messages" on public.contact_messages;
create policy "Admins read contact_messages" on public.contact_messages
  for select to authenticated using (public.is_admin(auth.uid()));
create policy "Admins delete contact_messages" on public.contact_messages
  for delete to authenticated using (public.is_admin(auth.uid()));

-- To apply once this code is live: visitor rows stop being readable by the public.
-- drop policy if exists "Allow anonymous select on visitors" on public.visitors;

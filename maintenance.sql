-- TTCCUL global maintenance mode
-- Run once in Supabase SQL Editor. Safe to run again.
-- Preview and Production have independent switches to make Preview testing safe.

create table if not exists public.site_maintenance (
  environment text primary key check (environment in ('production', 'preview')),
  enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by text
);

insert into public.site_maintenance (environment, enabled)
values ('production', false), ('preview', false)
on conflict (environment) do nothing;

alter table public.site_maintenance enable row level security;

revoke all on public.site_maintenance from public, anon, authenticated;
grant select on public.site_maintenance to anon, authenticated;
grant update (enabled) on public.site_maintenance to authenticated;

drop policy if exists "maintenance settings are publicly readable" on public.site_maintenance;
create policy "maintenance settings are publicly readable"
  on public.site_maintenance
  for select
  to anon, authenticated
  using (true);

drop policy if exists "TTCCUL admin can update maintenance settings" on public.site_maintenance;
create policy "TTCCUL admin can update maintenance settings"
  on public.site_maintenance
  for update
  to authenticated
  using ((auth.jwt() ->> 'email') = 'info@ttccul.com')
  with check ((auth.jwt() ->> 'email') = 'info@ttccul.com');

create table if not exists public.site_maintenance_audit (
  id bigint generated always as identity primary key,
  environment text not null check (environment in ('production', 'preview')),
  previous_enabled boolean not null,
  new_enabled boolean not null,
  changed_at timestamptz not null default now(),
  changed_by text
);

alter table public.site_maintenance_audit enable row level security;

revoke all on public.site_maintenance_audit from public, anon, authenticated;
grant select on public.site_maintenance_audit to authenticated;

drop policy if exists "TTCCUL admin can read maintenance audit" on public.site_maintenance_audit;
create policy "TTCCUL admin can read maintenance audit"
  on public.site_maintenance_audit
  for select
  to authenticated
  using ((auth.jwt() ->> 'email') = 'info@ttccul.com');

create or replace function public.set_site_maintenance_metadata()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if old.enabled is distinct from new.enabled then
    new.updated_at := now();
    new.updated_by := auth.jwt() ->> 'email';
  end if;
  return new;
end;
$$;

create or replace function public.audit_site_maintenance_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.site_maintenance_audit (
    environment,
    previous_enabled,
    new_enabled,
    changed_at,
    changed_by
  )
  values (
    new.environment,
    old.enabled,
    new.enabled,
    now(),
    coalesce(auth.jwt() ->> 'email', new.updated_by, 'unknown')
  );
  return new;
end;
$$;

drop trigger if exists site_maintenance_set_metadata on public.site_maintenance;
create trigger site_maintenance_set_metadata
  before update of enabled on public.site_maintenance
  for each row
  when (old.enabled is distinct from new.enabled)
  execute function public.set_site_maintenance_metadata();

drop trigger if exists site_maintenance_write_audit on public.site_maintenance;
create trigger site_maintenance_write_audit
  after update of enabled on public.site_maintenance
  for each row
  when (old.enabled is distinct from new.enabled)
  execute function public.audit_site_maintenance_change();

-- Explicitly revoke direct function execution. These functions are invoked only by their triggers.
revoke all on function public.set_site_maintenance_metadata() from public, anon, authenticated;
revoke all on function public.audit_site_maintenance_change() from public, anon, authenticated;

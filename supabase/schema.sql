-- Butwal Civic database schema
create extension if not exists pgcrypto;

do $$ begin
 create type public.user_role as enum ('citizen','municipal_staff');
exception when duplicate_object then null; end $$;
do $$ begin
 create type public.report_status as enum ('submitted','under_review','in_progress','resolved','rejected');
exception when duplicate_object then null; end $$;
do $$ begin
 create type public.report_priority as enum ('Low','Medium','High');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text,
 role public.user_role not null default 'citizen',
 created_at timestamptz not null default now()
);
create table if not exists public.reports (
 id uuid primary key default gen_random_uuid(),
 reporter_id uuid not null references public.profiles(id),
 title text not null check(length(title) between 3 and 120),
 description text not null,
 category text not null,
 location_name text not null,
 latitude double precision not null check(latitude between -90 and 90),
 longitude double precision not null check(longitude between -180 and 180),
 image_path text,
 image_data text,
 priority public.report_priority not null default 'Medium',
 status public.report_status not null default 'submitted',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.reports add column if not exists image_data text;
create table if not exists public.report_updates (
 id uuid primary key default gen_random_uuid(),
 report_id uuid not null references public.reports(id) on delete cascade,
 staff_id uuid not null references public.profiles(id),
 previous_status public.report_status,
 new_status public.report_status not null,
 note text not null,
 created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.profiles(id,full_name,role) values(new.id, coalesce(new.raw_user_meta_data->>'full_name',''), 'citizen');
 return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at=now(); return new; end; $$;
drop trigger if exists reports_touch_updated_at on public.reports;
create trigger reports_touch_updated_at before update on public.reports for each row execute procedure public.touch_updated_at();

create or replace function public.is_municipal_staff() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='municipal_staff');
$$;

alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.report_updates enable row level security;

-- A user may read their own profile. Staff may read profiles for administration.
drop policy if exists "profile self read" on public.profiles;
create policy "profile self read" on public.profiles for select to authenticated using(id=auth.uid() or public.is_municipal_staff());
drop policy if exists "profile self update name only" on public.profiles;
create policy "profile self update name only" on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid() and role='citizen');

-- Public report listing/details are intentionally limited to non-sensitive report fields by the application.
drop policy if exists "public read reports" on public.reports;
create policy "public read reports" on public.reports for select to anon,authenticated using(true);
drop policy if exists "citizens create own reports" on public.reports;
create policy "citizens create own reports" on public.reports for insert to authenticated with check(reporter_id=auth.uid() and status='submitted');
drop policy if exists "staff update reports" on public.reports;
create policy "staff update reports" on public.reports for update to authenticated using(public.is_municipal_staff()) with check(public.is_municipal_staff());
drop policy if exists "staff read report updates" on public.report_updates;
create policy "staff read report updates" on public.report_updates for select to authenticated using(public.is_municipal_staff() or exists(select 1 from public.reports r where r.id=report_id and r.reporter_id=auth.uid()));
drop policy if exists "staff insert report updates" on public.report_updates;
create policy "staff insert report updates" on public.report_updates for insert to authenticated with check(public.is_municipal_staff() and staff_id=auth.uid());

-- Staff-only atomic update + audit history. Do not allow client-side status edits by citizens.
create or replace function public.staff_update_report(p_report_id uuid,p_new_status public.report_status,p_new_priority public.report_priority,p_note text)
returns void language plpgsql security definer set search_path=public as $$
declare old_status public.report_status;
begin
 if not public.is_municipal_staff() then raise exception 'Municipal staff access required'; end if;
 if length(trim(coalesce(p_note,'')))=0 then raise exception 'A staff note is required'; end if;
 select status into old_status from public.reports where id=p_report_id for update;
 if old_status is null then raise exception 'Report not found'; end if;
 update public.reports set status=p_new_status,priority=p_new_priority where id=p_report_id;
 insert into public.report_updates(report_id,staff_id,previous_status,new_status,note)
 values(p_report_id,auth.uid(),old_status,p_new_status,trim(p_note));
end; $$;
revoke all on function public.staff_update_report(uuid,public.report_status,public.report_priority,text) from public;
grant execute on function public.staff_update_report(uuid,public.report_status,public.report_priority,text) to authenticated;

-- Storage: private bucket. Image paths are prefixed by the uploader's user UUID.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('report-images','report-images',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;
drop policy if exists "citizens upload own report images" on storage.objects;
create policy "citizens upload own report images" on storage.objects for insert to authenticated
with check(bucket_id='report-images' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "owners and staff read report images" on storage.objects;
create policy "owners and staff read report images" on storage.objects for select to authenticated
using(bucket_id='report-images' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_municipal_staff()));

-- Enable Realtime for report changes (run only if not already in publication).
do $$ begin
 alter publication supabase_realtime add table public.reports;
exception when duplicate_object then null; when undefined_object then null; end $$;

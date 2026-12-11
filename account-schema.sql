-- Run in a new Supabase project SQL editor. No secret keys in GitHub.
begin;
create table public.member_profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null check (char_length(trim(full_name)) between 1 and 120),
 kind text not null default 'public' check (kind in ('public','engineer','student','teacher')),
 discipline text not null default '' check (char_length(discipline)<=100),
 city text not null default '' check (char_length(city)<=100),
 created_at timestamptz not null default now()
);
create table public.member_roles (
 id uuid primary key references auth.users(id) on delete cascade,
 role text not null check (role in ('admin','super_admin'))
);
alter table public.member_profiles enable row level security;
alter table public.member_roles enable row level security;
revoke all on public.member_profiles, public.member_roles from public, anon, authenticated;
grant select on public.member_profiles,public.member_roles to authenticated;
grant insert(id,full_name,kind,discipline,city), update(id,full_name,kind,discipline,city) on public.member_profiles to authenticated;
create policy own_role on public.member_roles for select to authenticated using (id=(select auth.uid()));
create policy read_profile on public.member_profiles for select to authenticated using (
 id=(select auth.uid()) or exists(select 1 from public.member_roles r where r.id=(select auth.uid()) and r.role in ('admin','super_admin'))
);
create policy create_profile on public.member_profiles for insert to authenticated with check(id=(select auth.uid()));
create policy update_profile on public.member_profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
commit;
-- After the verified owner signs in, the database owner can assign their exact UUID:
-- insert into public.member_roles(id,role) values ('VERIFIED_OWNER_UUID','super_admin');
-- Never grant role writes to browser clients.

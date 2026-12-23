insert into storage.buckets(id,name,public,allowed_mime_types)
values ('characters','characters',true,array['application/json'])
on conflict(id) do nothing;

create table if not exists public.studio_motions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  frames jsonb not null
);
alter table public.studio_motions enable row level security;
revoke all on public.studio_motions from anon,authenticated;
grant select,insert on public.studio_motions to service_role;

-- Free community listings. Public readers see only rows shared by the owner.
create table if not exists public.avatar_gallery (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (length(title) between 1 and 64),
  created_at timestamptz not null default now(),
  artwork jsonb not null check (octet_length(artwork::text) < 25165824),
  listed boolean default false not null
);
alter table public.avatar_gallery enable row level security;
revoke all on public.avatar_gallery from anon,authenticated;
grant select on public.avatar_gallery to anon,authenticated;
grant insert(title,artwork,listed),update(listed),delete on public.avatar_gallery to authenticated;
drop policy if exists gallery_read on public.avatar_gallery;
create policy gallery_read on public.avatar_gallery for select using (listed or auth.uid()=owner);
drop policy if exists gallery_add on public.avatar_gallery;
create policy gallery_add on public.avatar_gallery for insert to authenticated with check (auth.uid()=owner);
drop policy if exists gallery_change on public.avatar_gallery;
create policy gallery_change on public.avatar_gallery for update to authenticated using (auth.uid()=owner) with check (auth.uid()=owner);
drop policy if exists gallery_remove on public.avatar_gallery;
create policy gallery_remove on public.avatar_gallery for delete to authenticated using (auth.uid()=owner);

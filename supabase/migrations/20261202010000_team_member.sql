-- Team roster shown on /team. Not linked to auth accounts; any signed-in team account can add, edit and delete.
-- Checks use char_length (not private.*) because authenticated writes go straight to the table under RLS.
create table public.team_member (
  id uuid primary key default gen_random_uuid(),
  team text not null check (team in ('커뮤니케이션팀','기자팀')),
  name text not null check (char_length(name) between 1 and 50),
  role text not null check (char_length(role) between 1 and 30),
  email text not null check (char_length(email) between 3 and 254),
  duties text not null default '' check (char_length(duties) <= 200),
  photo_path text check (photo_path ~ '^[0-9a-f-]{36}\.(png|jpg|webp)$'),
  created_at timestamptz not null default now()
);
create index team_member_order on public.team_member(team, created_at);

alter table public.team_member enable row level security;
create policy "team manages roster" on public.team_member for all to authenticated
  using ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'),'false')<>'true')
  with check ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'),'false')<>'true');
revoke all on public.team_member from anon, authenticated;
grant select, insert, update, delete on public.team_member to authenticated;

-- Private bucket for roster photos: flat {uuid}.{ext} paths, read through signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('team-photos', 'team-photos', false, 5242880, array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

create policy "team-photos: team reads" on storage.objects for select to authenticated
  using (bucket_id = 'team-photos' and coalesce((select auth.jwt()->>'is_anonymous'),'false')<>'true');
create policy "team-photos: team uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'team-photos' and coalesce((select auth.jwt()->>'is_anonymous'),'false')<>'true');
create policy "team-photos: team deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'team-photos' and coalesce((select auth.jwt()->>'is_anonymous'),'false')<>'true');

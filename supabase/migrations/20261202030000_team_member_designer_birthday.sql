-- 커뮤니케이션팀 is renamed 디자이너팀 (existing rows move with it), and members get an optional birthday.
alter table public.team_member drop constraint team_member_team_check;
update public.team_member set team = '디자이너팀' where team = '커뮤니케이션팀';
alter table public.team_member add constraint team_member_team_check check (team in ('디자이너팀','기자팀'));
alter table public.team_member add column birthday date;

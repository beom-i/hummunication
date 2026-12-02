-- The roster no longer tracks role or duties (cards show photo, name and email only).
alter table public.team_member drop column role, drop column duties;

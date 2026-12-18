-- Seed initial About metadata idempotently
insert into public.site_about (
  founder_info,
  organizing_team_json,
  milestones_json,
  contact_email,
  location
)
select
  'Rangeela Star — Tirilbasa, Chaibasa. Your home for football matches, and community stories.',
  '[]'::jsonb,
  '[]'::jsonb,
  'hello@rangeelastar.com',
  'Tirilbasa, Chaibasa'
where not exists (select 1 from public.site_about);

-- Rangeela Star: Admin-only lockdown migration
-- Run this in Supabase SQL Editor and also turn OFF
-- "Allow new users to sign up" in Authentication -> Sign In / Providers.

-- 1. Tournaments: Admin-only writes (public read retained)
drop policy if exists "Organizers and admins can create tournaments" on public.tournaments;
drop policy if exists "Organizers and admins can update tournaments" on public.tournaments;
drop policy if exists "Only admins can create tournaments" on public.tournaments;
drop policy if exists "Only admins can update tournaments" on public.tournaments;

create policy "Only admins can create tournaments"
  on public.tournaments for insert
  to authenticated
  with check (public.is_admin());

create policy "Only admins can update tournaments"
  on public.tournaments for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 2. Teams: Admin-only writes (public read retained)
drop policy if exists "Organizers and admins can create teams" on public.teams;
drop policy if exists "Organizers and admins can update teams" on public.teams;
drop policy if exists "Organizers and admins can delete teams" on public.teams;
drop policy if exists "Only admins can create teams" on public.teams;
drop policy if exists "Only admins can update teams" on public.teams;
drop policy if exists "Only admins can delete teams" on public.teams;

create policy "Only admins can create teams"
  on public.teams for insert
  to authenticated
  with check (public.is_admin());

create policy "Only admins can update teams"
  on public.teams for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Only admins can delete teams"
  on public.teams for delete
  to authenticated
  using (public.is_admin());

-- 3. Matches: Admin-only writes (public read retained)
drop policy if exists "Organizers and admins can create matches" on public.matches;
drop policy if exists "Organizers and admins can update matches and results" on public.matches;
drop policy if exists "Only admins can create matches" on public.matches;
drop policy if exists "Only admins can update matches and results" on public.matches;

create policy "Only admins can create matches"
  on public.matches for insert
  to authenticated
  with check (public.is_admin());

create policy "Only admins can update matches and results"
  on public.matches for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Match events: Admin-only writes (public read retained)
drop policy if exists "Organizers and admins can create match events" on public.match_events;
drop policy if exists "Organizers and admins can update match events" on public.match_events;
drop policy if exists "Organizers and admins can delete match events" on public.match_events;
drop policy if exists "Only admins can create match events" on public.match_events;
drop policy if exists "Only admins can update match events" on public.match_events;
drop policy if exists "Only admins can delete match events" on public.match_events;

create policy "Only admins can create match events"
  on public.match_events for insert
  to authenticated
  with check (public.is_admin());

create policy "Only admins can update match events"
  on public.match_events for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Only admins can delete match events"
  on public.match_events for delete
  to authenticated
  using (public.is_admin());

-- 5. Announcements: Admin-only writes (public read retained)
drop policy if exists "Organizers and admins can create announcements" on public.announcements;
drop policy if exists "Organizers and admins can update announcements" on public.announcements;
drop policy if exists "Only admins can create announcements" on public.announcements;
drop policy if exists "Only admins can update announcements" on public.announcements;

create policy "Only admins can create announcements"
  on public.announcements for insert
  to authenticated
  with check (public.is_admin());

create policy "Only admins can update announcements"
  on public.announcements for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 6. Posts: Admin-only create/edit/delete (public read retained)
drop policy if exists "Authenticated users can create posts" on public.posts;
drop policy if exists "Users can update their own posts" on public.posts;
drop policy if exists "Organizers and admins can feature or edit posts" on public.posts;
drop policy if exists "Users or admins can delete posts" on public.posts;
drop policy if exists "Only admins can create posts" on public.posts;
drop policy if exists "Only admins can update posts" on public.posts;
drop policy if exists "Only admins can delete posts" on public.posts;

create policy "Only admins can create posts"
  on public.posts for insert
  to authenticated
  with check (public.is_admin() and auth.uid() = user_id);

create policy "Only admins can update posts"
  on public.posts for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Only admins can delete posts"
  on public.posts for delete
  to authenticated
  using (public.is_admin());

-- 7. Remove write & public access for likes, comments, and reports
drop policy if exists "Public can read post likes" on public.post_likes;
drop policy if exists "Authenticated users can like posts" on public.post_likes;
drop policy if exists "Authenticated users can remove their own likes" on public.post_likes;

drop policy if exists "Public can read post comments" on public.post_comments;
drop policy if exists "Authenticated users can create comments" on public.post_comments;
drop policy if exists "Users can edit their own comments" on public.post_comments;
drop policy if exists "Users or admins can delete comments" on public.post_comments;

drop policy if exists "Admins can view all reports and reporters see own" on public.reported_posts;
drop policy if exists "Authenticated users can report posts" on public.reported_posts;
drop policy if exists "Only admins can moderate reported posts" on public.reported_posts;
drop policy if exists "Only admins can delete reported post records" on public.reported_posts;

-- 8. Stop broadcasting likes & comments on Supabase Realtime
do $$
begin
  alter publication supabase_realtime drop table public.post_likes;
exception
  when undefined_object then null;
  when invalid_parameter_value then null;
end $$;

do $$
begin
  alter publication supabase_realtime drop table public.post_comments;
exception
  when undefined_object then null;
  when invalid_parameter_value then null;
end $$;

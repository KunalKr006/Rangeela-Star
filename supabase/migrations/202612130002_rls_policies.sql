-- Rangeela Star: Row Level Security (RLS) Policies

-- Security-definer role helpers (prevent RLS infinite recursion on public.profiles)
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

create or replace function public.is_organizer_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() in ('organizer', 'admin'), false);
$$;

grant execute on function public.current_user_role() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_organizer_or_admin() to anon, authenticated;

-- Defense-in-depth trigger: only Admins (or privileged SQL editor/service_role sessions)
-- can alter profiles.role.
create or replace function public.enforce_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Only admins can assign or modify user roles';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_enforce_role_change on public.profiles;
create trigger profiles_enforce_role_change
  before update on public.profiles
  for each row execute function public.enforce_profile_role_change();

-- Enable RLS across all tables
alter table public.profiles enable row level security;
alter table public.tournaments enable row level security;
alter table public.teams enable row level security;
alter table public.matches enable row level security;
alter table public.match_events enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.announcements enable row level security;
alter table public.reported_posts enable row level security;
alter table public.site_about enable row level security;

-- ==========================================
-- 1. profiles
-- ==========================================
create policy "Public can read profiles"
  on public.profiles for select
  using (true);

create policy "Users can insert their own default profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id and role = 'user');

create policy "Users can update their own profile without changing role"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id and role = public.current_user_role());

create policy "Admins can update any profile and assign roles"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ==========================================
-- 2. tournaments
-- ==========================================
create policy "Public can read tournaments"
  on public.tournaments for select
  using (true);

create policy "Organizers and admins can create tournaments"
  on public.tournaments for insert
  to authenticated
  with check (public.is_organizer_or_admin());

create policy "Organizers and admins can update tournaments"
  on public.tournaments for update
  to authenticated
  using (public.is_organizer_or_admin())
  with check (public.is_organizer_or_admin());

create policy "Only admins can delete tournaments"
  on public.tournaments for delete
  to authenticated
  using (public.is_admin());

-- ==========================================
-- 3. teams
-- ==========================================
create policy "Public can read teams"
  on public.teams for select
  using (true);

create policy "Organizers and admins can create teams"
  on public.teams for insert
  to authenticated
  with check (public.is_organizer_or_admin());

create policy "Organizers and admins can update teams"
  on public.teams for update
  to authenticated
  using (public.is_organizer_or_admin())
  with check (public.is_organizer_or_admin());

create policy "Organizers and admins can delete teams"
  on public.teams for delete
  to authenticated
  using (public.is_organizer_or_admin());

-- ==========================================
-- 4. matches
-- ==========================================
create policy "Public can read matches"
  on public.matches for select
  using (true);

create policy "Organizers and admins can create matches"
  on public.matches for insert
  to authenticated
  with check (public.is_organizer_or_admin());

create policy "Organizers and admins can update matches and results"
  on public.matches for update
  to authenticated
  using (public.is_organizer_or_admin())
  with check (public.is_organizer_or_admin());

create policy "Only admins can delete matches"
  on public.matches for delete
  to authenticated
  using (public.is_admin());

-- ==========================================
-- 5. match_events
-- ==========================================
create policy "Public can read match events"
  on public.match_events for select
  using (true);

create policy "Organizers and admins can create match events"
  on public.match_events for insert
  to authenticated
  with check (public.is_organizer_or_admin());

create policy "Organizers and admins can update match events"
  on public.match_events for update
  to authenticated
  using (public.is_organizer_or_admin())
  with check (public.is_organizer_or_admin());

create policy "Organizers and admins can delete match events"
  on public.match_events for delete
  to authenticated
  using (public.is_organizer_or_admin());

-- ==========================================
-- 6. posts
-- ==========================================
create policy "Public can read posts"
  on public.posts for select
  using (true);

create policy "Authenticated users can create posts"
  on public.posts for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and (is_featured = false or public.is_organizer_or_admin())
  );

create policy "Users can update their own posts"
  on public.posts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (is_featured = false or public.is_organizer_or_admin())
  );

create policy "Organizers and admins can feature or edit posts"
  on public.posts for update
  to authenticated
  using (public.is_organizer_or_admin())
  with check (public.is_organizer_or_admin());

create policy "Users or admins can delete posts"
  on public.posts for delete
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

-- ==========================================
-- 7. post_likes
-- ==========================================
create policy "Public can read post likes"
  on public.post_likes for select
  using (true);

create policy "Authenticated users can like posts"
  on public.post_likes for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Authenticated users can remove their own likes"
  on public.post_likes for delete
  to authenticated
  using (auth.uid() = user_id);

-- ==========================================
-- 8. post_comments
-- ==========================================
create policy "Public can read post comments"
  on public.post_comments for select
  using (true);

create policy "Authenticated users can create comments"
  on public.post_comments for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can edit their own comments"
  on public.post_comments for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users or admins can delete comments"
  on public.post_comments for delete
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

-- ==========================================
-- 9. announcements
-- ==========================================
create policy "Public can read announcements"
  on public.announcements for select
  using (true);

create policy "Organizers and admins can create announcements"
  on public.announcements for insert
  to authenticated
  with check (public.is_organizer_or_admin());

create policy "Organizers and admins can update announcements"
  on public.announcements for update
  to authenticated
  using (public.is_organizer_or_admin())
  with check (public.is_organizer_or_admin());

create policy "Only admins can delete announcements"
  on public.announcements for delete
  to authenticated
  using (public.is_admin());

-- ==========================================
-- 10. reported_posts
-- ==========================================
create policy "Admins can view all reports and reporters see own"
  on public.reported_posts for select
  to authenticated
  using (public.is_admin() or auth.uid() = reported_by);

create policy "Authenticated users can report posts"
  on public.reported_posts for insert
  to authenticated
  with check (auth.uid() = reported_by and status = 'pending');

create policy "Only admins can moderate reported posts"
  on public.reported_posts for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Only admins can delete reported post records"
  on public.reported_posts for delete
  to authenticated
  using (public.is_admin());

-- ==========================================
-- 11. site_about
-- ==========================================
create policy "Public can read site about info"
  on public.site_about for select
  using (true);

create policy "Only admins can insert site about info"
  on public.site_about for insert
  to authenticated
  with check (public.is_admin());

create policy "Only admins can update site about info"
  on public.site_about for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Only admins can delete site about info"
  on public.site_about for delete
  to authenticated
  using (public.is_admin());

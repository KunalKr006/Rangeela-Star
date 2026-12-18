-- Rangeela Star: Initial PostgreSQL Schema
-- Covers profiles, tournaments, teams, matches, match_events, posts,
-- post_likes, post_comments, announcements, reported_posts, and site_about.

create extension if not exists "pgcrypto";

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  username text unique,
  avatar_url text,
  cover_url text,
  bio text,
  location text,
  role text not null default 'user' check (role in ('user', 'organizer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Automatically provision a profile row on auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_username text;
begin
  requested_username := nullif(lower(trim(coalesce(new.raw_user_meta_data->>'username', ''))), '');

  insert into public.profiles (id, full_name, username, avatar_url, role)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data->>'full_name', '')), ''),
    requested_username,
    nullif(trim(coalesce(new.raw_user_meta_data->>'avatar_url', '')), ''),
    'user'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Tournaments
create table if not exists public.tournaments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  poster_url text,
  banner_url text,
  start_date timestamptz not null,
  end_date timestamptz not null,
  venue text not null,
  status text not null default 'upcoming' check (status in ('upcoming', 'ongoing', 'completed')),
  registration_status text not null default 'open' check (registration_status in ('open', 'closed', 'full')),
  entry_fee numeric(10, 2) not null default 0 check (entry_fee >= 0),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tournaments_valid_dates check (end_date >= start_date)
);

create trigger tournaments_set_updated_at
  before update on public.tournaments
  for each row execute function public.set_updated_at();

-- 3. Teams
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  name text not null,
  logo_url text,
  captain_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint teams_unique_name_per_tournament unique (tournament_id, name)
);

create trigger teams_set_updated_at
  before update on public.teams
  for each row execute function public.set_updated_at();

-- 4. Matches
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  team_a_id uuid not null references public.teams(id) on delete cascade,
  team_b_id uuid not null references public.teams(id) on delete cascade,
  match_date timestamptz not null,
  venue text not null,
  status text not null default 'upcoming' check (status in ('upcoming', 'live', 'completed')),
  description text,
  score_a integer not null default 0 check (score_a >= 0),
  score_b integer not null default 0 check (score_b >= 0),
  motm_player text,
  stage text not null default 'group',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint matches_distinct_teams check (team_a_id <> team_b_id)
);

create trigger matches_set_updated_at
  before update on public.matches
  for each row execute function public.set_updated_at();

-- 5. Match Events
create table if not exists public.match_events (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  player_name text not null,
  minute integer not null check (minute >= 0),
  event_type text not null check (event_type in ('goal', 'card')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger match_events_set_updated_at
  before update on public.match_events
  for each row execute function public.set_updated_at();

-- 6. Community Posts
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  tournament_id uuid references public.tournaments(id) on delete set null,
  content text not null,
  media_url text,
  media_type text not null default 'text' check (media_type in ('text', 'photo', 'video')),
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger posts_set_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

-- 7. Post Likes
create table if not exists public.post_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint post_likes_unique_user_post unique (post_id, user_id)
);

-- 8. Post Comments
create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger post_comments_set_updated_at
  before update on public.post_comments
  for each row execute function public.set_updated_at();

-- 9. Announcements
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  tournament_id uuid references public.tournaments(id) on delete cascade,
  match_id uuid references public.matches(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger announcements_set_updated_at
  before update on public.announcements
  for each row execute function public.set_updated_at();

-- 10. Reported Posts (Moderation Queue)
create table if not exists public.reported_posts (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  reported_by uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger reported_posts_set_updated_at
  before update on public.reported_posts
  for each row execute function public.set_updated_at();

-- 11. Site About Metadata
create table if not exists public.site_about (
  id uuid primary key default gen_random_uuid(),
  founder_info text not null,
  organizing_team_json jsonb not null default '[]'::jsonb,
  milestones_json jsonb not null default '[]'::jsonb,
  contact_email text not null,
  location text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger site_about_set_updated_at
  before update on public.site_about
  for each row execute function public.set_updated_at();

-- Helpful Indexes for Query Performance
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_tournaments_status on public.tournaments(status);
create index if not exists idx_tournaments_start_date on public.tournaments(start_date);
create index if not exists idx_teams_tournament_id on public.teams(tournament_id);
create index if not exists idx_matches_tournament_id on public.matches(tournament_id);
create index if not exists idx_matches_status on public.matches(status);
create index if not exists idx_matches_date on public.matches(match_date);
create index if not exists idx_match_events_match_id on public.match_events(match_id);
create index if not exists idx_posts_user_id on public.posts(user_id);
create index if not exists idx_posts_tournament_id on public.posts(tournament_id);
create index if not exists idx_posts_created_at on public.posts(created_at desc);
create index if not exists idx_post_likes_post_id on public.post_likes(post_id);
create index if not exists idx_post_comments_post_id on public.post_comments(post_id);
create index if not exists idx_announcements_created_at on public.announcements(created_at desc);
create index if not exists idx_reported_posts_status on public.reported_posts(status, created_at desc);

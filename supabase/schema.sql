-- =====================================================================
--  SOUR RIOT  ·  Supabase database schema
--  Paste this whole file into Supabase → SQL Editor → New query → Run.
--  Safe to re-run: it creates what is missing and replaces functions.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- PROFILES  (one row per signed-up user)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  handle          text unique check (handle ~ '^[a-z0-9_]{3,20}$'),
  display_name    text check (char_length(display_name) <= 40),
  bio             text check (char_length(bio) <= 200),
  langs           text[] not null default '{en}',
  topics          text[] not null default '{}',
  keywords        text[] not null default '{}',
  blocked         text[] not null default '{}',
  feed_view       text   not null default 'cards' check (feed_view in ('lite','cards','stream')),
  role            text   not null default 'user'  check (role in ('user','moderator','admin')),
  is_verified     boolean not null default false,
  approved_posts  int    not null default 0,
  credits         int    not null default 0,
  onboarded       boolean not null default false,
  created_at      timestamptz not null default now()
);

-- Helper checks used by policies and functions
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role in ('moderator','admin'));
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'admin');
$$;

-- Trusted = can post short video
create or replace function public.is_trusted(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = uid
      and ( p.is_verified
         or p.role in ('moderator','admin')
         or (p.approved_posts >= 3 and p.created_at < now() - interval '7 days') )
  );
$$;

-- Create a profile automatically when someone signs up
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Users can edit their own profile, but never their role, badge or counters
create or replace function public.protect_profile_columns() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') in ('authenticated','anon') and not public.is_staff() then
    new.role           := old.role;
    new.is_verified    := old.is_verified;
    new.approved_posts := old.approved_posts;
    new.credits        := old.credits;
    new.created_at     := old.created_at;
  end if;
  if coalesce(auth.role(), '') in ('authenticated','anon') and not public.is_admin() then
    new.role := old.role;  -- only admins change roles
  end if;
  return new;
end $$;

drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- ---------------------------------------------------------------------
-- TOPICS
-- ---------------------------------------------------------------------
create table if not exists public.topics (
  slug        text primary key check (slug ~ '^[a-z0-9-]{2,40}$'),
  name        text not null,
  description text,
  keywords    text[] not null default '{}',
  sort        int not null default 100,
  created_at  timestamptz not null default now()
);

create table if not exists public.topic_proposals (
  id          bigserial primary key,
  keyword     text not null check (char_length(keyword) between 2 and 40),
  note        text check (char_length(note) <= 200),
  proposed_by uuid references public.profiles(id) on delete set null default auth.uid(),
  status      text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- SOURCES  (RSS feeds the collector reads)
-- ---------------------------------------------------------------------
create table if not exists public.sources (
  id            bigserial primary key,
  name          text not null,
  feed_url      text not null unique,
  homepage      text,
  type          text not null check (type in ('outlet','blog','reddit','factcheck')),
  lang          text not null default 'en',
  default_topic text references public.topics(slug) on delete set null,
  verified      boolean not null default false,
  active        boolean not null default true,
  last_fetched  timestamptz,
  last_ok       timestamptz,
  fail_count    int not null default 0,
  last_error    text,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- ITEMS  (both collected news and user posts live here)
-- ---------------------------------------------------------------------
create table if not exists public.items (
  id                 bigserial primary key,
  kind               text not null check (kind in ('outlet','blog','reddit','factcheck','user')),
  source_id          bigint references public.sources(id) on delete set null,
  author_id          uuid references public.profiles(id) on delete cascade,
  title              text not null check (char_length(title) between 3 and 300),
  summary            text check (char_length(summary) <= 600),
  body               text check (char_length(body) <= 20000),
  url                text unique,
  image_url          text,
  video_url          text,
  lang               text not null default 'en',
  topics             text[] not null default '{}',
  post_type          text check (post_type in ('link','text','long','media')),
  label              text check (label in ('news','opinion','question','eyewitness','analysis')),
  status             text not null default 'published'
                     check (status in ('pending','published','hidden','rejected')),
  mod_note           text,
  ai_verdict         text,
  ai_reason          text,
  ai_checked_at      timestamptz,
  verified           boolean not null default false,
  up_count           int  not null default 0,
  down_count         int  not null default 0,
  vote_score         real not null default 0,
  needs_source_count int  not null default 0,
  comment_count      int  not null default 0,
  flag_count         int  not null default 0,
  published_at       timestamptz not null default now(),
  created_at         timestamptz not null default now()
);

create index if not exists items_status_time on public.items (status, published_at desc);
create index if not exists items_topics      on public.items using gin (topics);
create index if not exists items_lang        on public.items (lang);
create index if not exists items_author      on public.items (author_id);

-- User posts: force safe values, apply the posting gate
create or replace function public.items_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare p public.profiles;
begin
  -- the collector (service role) inserts news directly; skip the gate for it
  if coalesce(auth.role(), '') not in ('authenticated','anon') then
    return new;
  end if;

  if auth.uid() is null then raise exception 'Sign in to post'; end if;
  select * into p from public.profiles where id = auth.uid();
  if p.handle is null then raise exception 'Pick a handle before posting'; end if;

  new.kind := 'user';
  new.author_id := auth.uid();
  new.source_id := null;
  new.verified := p.is_verified;
  new.up_count := 0; new.down_count := 0; new.vote_score := 0;
  new.needs_source_count := 0; new.comment_count := 0; new.flag_count := 0;
  new.ai_verdict := null; new.ai_reason := null; new.ai_checked_at := null; new.mod_note := null;
  new.published_at := now(); new.created_at := now();

  if new.label is null then raise exception 'Every post needs a label'; end if;
  if coalesce(array_length(new.topics, 1), 0) = 0 then raise exception 'Pick a topic for your post'; end if;
  if new.post_type = 'link' and coalesce(new.url, '') = '' then raise exception 'Link posts need a source link'; end if;
  if new.label = 'news' and coalesce(new.url, '') = '' and new.image_url is null and new.video_url is null then
    raise exception 'News posts need a source link, photo or video';
  end if;
  if new.video_url is not null and not public.is_trusted(auth.uid()) then
    raise exception 'Video unlocks after 3 approved posts and a week on Sour Riot';
  end if;

  -- rate limit: 10 posts per day
  if (select count(*) from public.items
      where author_id = auth.uid() and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Daily post limit reached, try again tomorrow';
  end if;

  -- posting gate: first 3 posts wait for approval
  if public.is_staff() or p.approved_posts >= 3 then
    new.status := 'published';
  else
    new.status := 'pending';
  end if;
  return new;
end $$;

drop trigger if exists items_gate on public.items;
create trigger items_gate before insert on public.items
  for each row execute function public.items_before_insert();

-- ---------------------------------------------------------------------
-- VOTES  (one per account; young accounts count half)
-- ---------------------------------------------------------------------
create table if not exists public.votes (
  item_id    bigint not null references public.items(id) on delete cascade,
  user_id    uuid   not null references public.profiles(id) on delete cascade default auth.uid(),
  value      smallint not null check (value in (-1, 1)),
  weight     real not null default 1,
  created_at timestamptz not null default now(),
  primary key (item_id, user_id)
);

create or replace function public.votes_before_write() returns trigger
language plpgsql security definer set search_path = public as $$
declare age interval;
begin
  new.user_id := auth.uid();
  select now() - created_at into age from public.profiles where id = auth.uid();
  new.weight := case when age < interval '7 days' then 0.5 else 1 end;
  if tg_op = 'INSERT' and (select count(*) from public.votes
      where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 120 then
    raise exception 'Slow down, too many votes in the last hour';
  end if;
  return new;
end $$;

drop trigger if exists votes_guard on public.votes;
create trigger votes_guard before insert or update on public.votes
  for each row execute function public.votes_before_write();

-- "Needs a source" tags
create table if not exists public.source_requests (
  item_id    bigint not null references public.items(id) on delete cascade,
  user_id    uuid   not null references public.profiles(id) on delete cascade default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (item_id, user_id)
);

-- ---------------------------------------------------------------------
-- COMMENTS  (one level of replies)
-- ---------------------------------------------------------------------
create table if not exists public.comments (
  id         bigserial primary key,
  item_id    bigint not null references public.items(id) on delete cascade,
  user_id    uuid   not null references public.profiles(id) on delete cascade default auth.uid(),
  parent_id  bigint references public.comments(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 2000),
  status     text not null default 'published' check (status in ('published','hidden')),
  created_at timestamptz not null default now()
);
create index if not exists comments_item on public.comments (item_id, created_at);

create or replace function public.comments_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare par public.comments;
begin
  if coalesce(auth.role(), '') in ('authenticated','anon') then
    new.user_id := auth.uid();
    new.status := 'published';
    if (select handle from public.profiles where id = auth.uid()) is null then
      raise exception 'Pick a handle before commenting';
    end if;
    if (select count(*) from public.comments
        where user_id = auth.uid() and created_at > now() - interval '10 minutes') >= 30 then
      raise exception 'Slow down, too many comments';
    end if;
  end if;
  if new.parent_id is not null then
    select * into par from public.comments where id = new.parent_id;
    if par.id is null or par.item_id <> new.item_id then raise exception 'Reply target not found'; end if;
    if par.parent_id is not null then new.parent_id := par.parent_id; end if;  -- keep it one level
  end if;
  return new;
end $$;

drop trigger if exists comments_guard on public.comments;
create trigger comments_guard before insert on public.comments
  for each row execute function public.comments_before_insert();

-- ---------------------------------------------------------------------
-- FLAGS
-- ---------------------------------------------------------------------
create table if not exists public.flags (
  id          bigserial primary key,
  item_id     bigint not null references public.items(id) on delete cascade,
  user_id     uuid   not null references public.profiles(id) on delete cascade default auth.uid(),
  reason      text not null check (reason in ('misinformation','hate','harassment','spam','nsfw','violence','copyright','other')),
  note        text check (char_length(note) <= 500),
  status      text not null default 'open' check (status in ('open','resolved','dismissed')),
  ai_verdict  text,
  created_at  timestamptz not null default now(),
  unique (item_id, user_id)
);

create or replace function public.flags_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') in ('authenticated','anon') then
    new.user_id := auth.uid();
    new.status := 'open';
    new.ai_verdict := null;
  end if;
  return new;
end $$;

drop trigger if exists flags_guard on public.flags;
create trigger flags_guard before insert on public.flags
  for each row execute function public.flags_before_insert();

-- ---------------------------------------------------------------------
-- Keep item counters in sync
-- ---------------------------------------------------------------------
create or replace function public.refresh_item_counts(p_item bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.items i set
    up_count   = coalesce((select count(*) from public.votes v where v.item_id = p_item and v.value = 1), 0),
    down_count = coalesce((select count(*) from public.votes v where v.item_id = p_item and v.value = -1), 0),
    vote_score = coalesce((select sum(v.value * v.weight) from public.votes v where v.item_id = p_item), 0),
    needs_source_count = coalesce((select count(*) from public.source_requests s where s.item_id = p_item), 0),
    comment_count = coalesce((select count(*) from public.comments c where c.item_id = p_item and c.status = 'published'), 0),
    flag_count = coalesce((select count(*) from public.flags f where f.item_id = p_item and f.status = 'open'), 0)
  where i.id = p_item;

  -- safety valve: 5 open flags hide a user post until a moderator looks
  update public.items set status = 'hidden', mod_note = 'Auto-hidden after 5 flags, waiting for review'
  where id = p_item and kind = 'user' and status = 'published' and flag_count >= 5 and not verified;
end $$;

create or replace function public.touch_item_counts() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.refresh_item_counts(coalesce(new.item_id, old.item_id));
  return null;
end $$;

drop trigger if exists votes_count on public.votes;
create trigger votes_count after insert or update or delete on public.votes
  for each row execute function public.touch_item_counts();
drop trigger if exists sreq_count on public.source_requests;
create trigger sreq_count after insert or delete on public.source_requests
  for each row execute function public.touch_item_counts();
drop trigger if exists comments_count on public.comments;
create trigger comments_count after insert or update or delete on public.comments
  for each row execute function public.touch_item_counts();
drop trigger if exists flags_count on public.flags;
create trigger flags_count after insert or update or delete on public.flags
  for each row execute function public.touch_item_counts();

-- ---------------------------------------------------------------------
-- GRIEVANCES  (IT Rules: anyone can file, staff review)
-- ---------------------------------------------------------------------
create table if not exists public.grievances (
  id         bigserial primary key,
  name       text not null check (char_length(name) <= 100),
  email      text not null check (char_length(email) <= 200),
  content_url text check (char_length(content_url) <= 500),
  category   text not null check (category in ('unlawful','impersonation','nudity','copyright','defamation','account','other')),
  details    text not null check (char_length(details) between 10 and 4000),
  status     text not null default 'open' check (status in ('open','in_progress','closed')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.profiles        enable row level security;
alter table public.topics          enable row level security;
alter table public.topic_proposals enable row level security;
alter table public.sources         enable row level security;
alter table public.items           enable row level security;
alter table public.votes           enable row level security;
alter table public.source_requests enable row level security;
alter table public.comments        enable row level security;
alter table public.flags           enable row level security;
alter table public.grievances      enable row level security;

do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- profiles: signed-in users see handles; you edit only yourself
create policy profiles_read   on public.profiles for select to authenticated using (true);
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_staff()) with check (id = auth.uid() or public.is_staff());

-- topics
create policy topics_read  on public.topics for select to authenticated using (true);
create policy topics_admin on public.topics for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- topic proposals
create policy tprop_insert on public.topic_proposals for insert to authenticated with check (proposed_by = auth.uid());
create policy tprop_read   on public.topic_proposals for select to authenticated using (proposed_by = auth.uid() or public.is_staff());
create policy tprop_staff  on public.topic_proposals for update to authenticated using (public.is_staff());

-- sources
create policy sources_read  on public.sources for select to authenticated using (true);
create policy sources_staff on public.sources for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- items
create policy items_read on public.items for select to authenticated
  using (status = 'published' or author_id = auth.uid() or public.is_staff());
create policy items_insert on public.items for insert to authenticated with check (author_id = auth.uid());
create policy items_staff_update on public.items for update to authenticated using (public.is_staff());
create policy items_delete on public.items for delete to authenticated using (author_id = auth.uid() or public.is_staff());

-- votes
create policy votes_read   on public.votes for select to authenticated using (user_id = auth.uid());
create policy votes_insert on public.votes for insert to authenticated with check (true);
create policy votes_update on public.votes for update to authenticated using (user_id = auth.uid());
create policy votes_delete on public.votes for delete to authenticated using (user_id = auth.uid());

-- needs-a-source tags
create policy sreq_read   on public.source_requests for select to authenticated using (user_id = auth.uid());
create policy sreq_insert on public.source_requests for insert to authenticated with check (user_id = auth.uid());
create policy sreq_delete on public.source_requests for delete to authenticated using (user_id = auth.uid());

-- comments
create policy comments_read on public.comments for select to authenticated
  using (status = 'published' or user_id = auth.uid() or public.is_staff());
create policy comments_insert on public.comments for insert to authenticated with check (true);
create policy comments_delete on public.comments for delete to authenticated using (user_id = auth.uid() or public.is_staff());
create policy comments_staff  on public.comments for update to authenticated using (public.is_staff());

-- flags
create policy flags_insert on public.flags for insert to authenticated with check (true);
create policy flags_read   on public.flags for select to authenticated using (user_id = auth.uid() or public.is_staff());
create policy flags_staff  on public.flags for update to authenticated using (public.is_staff());

-- grievances: open to the public, readable by staff
create policy griev_insert on public.grievances for insert to anon, authenticated with check (status = 'open');
create policy griev_staff  on public.grievances for select to authenticated using (public.is_staff());
create policy griev_update on public.grievances for update to authenticated using (public.is_staff());

-- ---------------------------------------------------------------------
-- FEED  (one function serves every tab)
--   p_tab:  'feed' | 'board' | 'fresh' | 'topic' | 'search' | 'mine'
--   p_sort: 'hot'  | 'top'  | 'new'
-- ---------------------------------------------------------------------
drop function if exists public.get_feed(text, text, text, text, int, int);
create or replace function public.get_feed(
  p_tab text default 'feed', p_sort text default 'hot', p_topic text default null,
  p_q text default null, p_limit int default 30, p_offset int default 0
) returns table (
  id bigint, kind text, title text, summary text, body text, url text, image_url text, video_url text,
  lang text, topics text[], post_type text, label text, status text, verified boolean,
  up_count int, down_count int, vote_score real, needs_source_count int, comment_count int,
  published_at timestamptz, source_name text, source_home text, author_handle text,
  author_verified boolean, my_vote smallint, my_needs_source boolean, score double precision
)
language sql stable security invoker set search_path = public as $$
  with me as (
    select coalesce(p.langs, '{en}') as langs, coalesce(p.topics, '{}') as topics,
           coalesce(p.keywords, '{}') as keywords, coalesce(p.blocked, '{}') as blocked
    from (select 1) one left join public.profiles p on p.id = auth.uid()
  ),
  base as (
    select i.*, s.name as s_name, s.homepage as s_home, pr.handle as a_handle,
           coalesce(pr.is_verified, false) as a_verified, pr.created_at as a_created,
           coalesce(pr.approved_posts, 0) as a_posts,
           greatest(extract(epoch from (now() - i.published_at)) / 3600.0, 0) as age_h,
           (i.topics && me.topics) as topic_hit,
           exists (select 1 from unnest(me.keywords) k
                   where i.title ilike '%' || k || '%' or coalesce(i.summary, '') ilike '%' || k || '%') as kw_hit
    from public.items i
    cross join me
    left join public.sources s   on s.id = i.source_id
    left join public.profiles pr on pr.id = i.author_id
    where (case when p_tab = 'mine' then i.author_id = auth.uid() else i.status = 'published' end)
      and (p_tab in ('mine','topic','search') or i.lang = any(me.langs) or i.kind = 'user')
      and not exists (select 1 from unnest(me.blocked) b
                      where b <> '' and (i.title ilike '%' || b || '%' or coalesce(i.summary, '') ilike '%' || b || '%'))
      and (p_tab <> 'topic'  or p_topic = any(i.topics))
      and (p_tab <> 'search' or i.title ilike '%' || coalesce(p_q, '') || '%' or coalesce(i.summary, '') ilike '%' || coalesce(p_q, '') || '%')
      and (p_tab <> 'fresh'  or (i.kind = 'user' and not coalesce(pr.is_verified, false)
                                 and (pr.created_at > now() - interval '30 days' or coalesce(pr.approved_posts, 0) < 20)))
      and (p_sort <> 'top' or i.published_at > now() - interval '7 days')
  ),
  scored as (
    select b.*,
      ( (1.0 + greatest(b.vote_score, -0.9) + 0.3 * b.comment_count - 0.2 * b.needs_source_count)
        / power(b.age_h + 2.0, 1.4) )
      * (case when p_tab = 'feed' then 1.0 + (case when b.topic_hit then 2.0 else 0 end)
                                       + (case when b.kw_hit then 3.0 else 0 end)
              else 1.0 end)
      * (case when b.verified or b.a_verified then 1.15 else 1.0 end) as hot
    from base b
  )
  select sc.id, sc.kind, sc.title, sc.summary, sc.body, sc.url, sc.image_url, sc.video_url,
         sc.lang, sc.topics, sc.post_type, sc.label, sc.status, (sc.verified or sc.a_verified),
         sc.up_count, sc.down_count, sc.vote_score, sc.needs_source_count, sc.comment_count,
         sc.published_at, sc.s_name, sc.s_home, sc.a_handle, sc.a_verified,
         (select v.value from public.votes v where v.item_id = sc.id and v.user_id = auth.uid()),
         exists (select 1 from public.source_requests r where r.item_id = sc.id and r.user_id = auth.uid()),
         sc.hot
  from scored sc
  order by
    case when p_sort = 'new' or p_tab = 'mine' then extract(epoch from sc.published_at) end desc nulls last,
    case when p_sort = 'top' then sc.vote_score end desc nulls last,
    sc.hot desc
  limit least(greatest(p_limit, 1), 60) offset greatest(p_offset, 0);
$$;

-- ---------------------------------------------------------------------
-- MODERATION  (staff only)
-- ---------------------------------------------------------------------
create or replace function public.moderate_item(p_id bigint, p_action text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare it public.items;
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  select * into it from public.items where id = p_id;
  if it.id is null then raise exception 'Item not found'; end if;

  if p_action in ('approve','restore') then
    update public.items set status = 'published', mod_note = p_note,
      published_at = case when it.status = 'pending' then now() else published_at end
    where id = p_id;
    if it.status = 'pending' and it.kind = 'user' then
      update public.profiles set approved_posts = approved_posts + 1 where id = it.author_id;
    end if;
    update public.flags set status = 'dismissed' where item_id = p_id and status = 'open';
  elsif p_action = 'reject' then
    update public.items set status = 'rejected', mod_note = p_note where id = p_id;
    update public.flags set status = 'resolved' where item_id = p_id and status = 'open';
  elsif p_action = 'hide' then
    update public.items set status = 'hidden', mod_note = p_note where id = p_id;
    update public.flags set status = 'resolved' where item_id = p_id and status = 'open';
  else
    raise exception 'Unknown action %', p_action;
  end if;
  perform public.refresh_item_counts(p_id);
end $$;

create or replace function public.set_user_status(p_user uuid, p_verified boolean default null, p_role text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.profiles set
    is_verified = coalesce(p_verified, is_verified),
    role = coalesce(p_role, role)
  where id = p_user;
end $$;

create or replace function public.review_topic_proposal(p_id bigint, p_approve boolean, p_slug text default null, p_name text default null)
returns void language plpgsql security definer set search_path = public as $$
declare tp public.topic_proposals;
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  select * into tp from public.topic_proposals where id = p_id;
  if tp.id is null then raise exception 'Proposal not found'; end if;
  if p_approve then
    insert into public.topics (slug, name, keywords, sort)
    values (coalesce(p_slug, regexp_replace(lower(tp.keyword), '[^a-z0-9]+', '-', 'g')),
            coalesce(p_name, initcap(tp.keyword)), array[lower(tp.keyword)], 200)
    on conflict (slug) do update set keywords = array(select distinct unnest(public.topics.keywords || excluded.keywords));
    update public.topic_proposals set status = 'approved' where id = p_id;
  else
    update public.topic_proposals set status = 'rejected' where id = p_id;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- STORAGE  (photos and short videos)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800,
        array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do nothing;

drop policy if exists media_upload on storage.objects;
drop policy if exists media_delete on storage.objects;
drop policy if exists media_read   on storage.objects;
create policy media_read on storage.objects for select using (bucket_id = 'media');
create policy media_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

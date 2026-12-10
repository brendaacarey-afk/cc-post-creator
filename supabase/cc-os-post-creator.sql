-- Post Creator tables, inside the CC OS database (Supabase project jodyaolbogyvfasspyof).
-- Run once by hand in the CC OS SQL editor. Safe to re-run.
-- Everything is prefixed pc_ so it never collides with CC OS tables.
-- Access: only CC OS users with the 'admin' or 'team' role can use the app, and all staff share one library.
-- Clients and the public only reach a post through the review-link functions below.

create or replace function public.pc_is_staff(_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.has_role(_user_id, 'admin'::public.app_role), false)
      or coalesce(public.has_role(_user_id, 'team'::public.app_role), false);
$$;
grant execute on function public.pc_is_staff(uuid) to authenticated;

-- Posts -----------------------------------------------------------------
create table if not exists public.pc_posts (
  id uuid primary key default gen_random_uuid(),
  -- Who created it. Kept (as null) if that CC OS user is ever deleted.
  user_id uuid references auth.users (id) on delete set null default auth.uid(),
  format text not null default 'ig_carousel'
    check (format in ('ig_carousel','ig_feed','ig_story','ig_reels','fb_square','fb_portrait')),
  title text not null default '',
  client_name text not null default '',
  -- Optional link to a CC OS client id. Kept loose (no foreign key) so the apps stay independent.
  client_id text,
  handle text not null default '',
  avatar_url text,
  location text not null default '',
  caption text not null default '',
  headline text not null default '',
  description text not null default '',
  cta text not null default '',
  objective text not null default '',
  campaign text not null default '',
  visual_notes text not null default '',
  show_campaign_info boolean not null default false,
  slides jsonb not null default '[]'::jsonb,
  status text not null default 'draft'
    check (status in ('draft','in_review','approved','changes_requested')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pc_posts_updated_idx on public.pc_posts (updated_at desc);

alter table public.pc_posts enable row level security;
drop policy if exists "pc staff read posts" on public.pc_posts;
drop policy if exists "pc staff create posts" on public.pc_posts;
drop policy if exists "pc staff update posts" on public.pc_posts;
drop policy if exists "pc staff delete posts" on public.pc_posts;
create policy "pc staff read posts" on public.pc_posts
  for select to authenticated using (public.pc_is_staff());
create policy "pc staff create posts" on public.pc_posts
  for insert to authenticated with check (public.pc_is_staff() and user_id = auth.uid());
create policy "pc staff update posts" on public.pc_posts
  for update to authenticated using (public.pc_is_staff()) with check (public.pc_is_staff());
create policy "pc staff delete posts" on public.pc_posts
  for delete to authenticated using (public.pc_is_staff());

-- Client feedback ---------------------------------------------------------
create table if not exists public.pc_post_feedback (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.pc_posts (id) on delete cascade,
  slide_index int,
  author_name text not null default 'Client',
  body text not null default '',
  kind text not null default 'comment' check (kind in ('comment','approve','changes')),
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists pc_post_feedback_post_idx on public.pc_post_feedback (post_id, created_at);

alter table public.pc_post_feedback enable row level security;
drop policy if exists "pc staff read feedback" on public.pc_post_feedback;
drop policy if exists "pc staff resolve feedback" on public.pc_post_feedback;
create policy "pc staff read feedback" on public.pc_post_feedback
  for select to authenticated using (public.pc_is_staff());
create policy "pc staff resolve feedback" on public.pc_post_feedback
  for update to authenticated using (public.pc_is_staff()) with check (public.pc_is_staff());

-- Library view with open-comment counts (runs with the caller's permissions).
create or replace view public.pc_posts_with_counts with (security_invoker = true) as
  select p.*,
    (select count(*) from public.pc_post_feedback f
      where f.post_id = p.id and f.kind <> 'approve' and not f.resolved)::int as open_comments
  from public.pc_posts p;

-- Review links: anyone with a post's id (an unguessable uuid) can view it and leave feedback.
-- Internal campaign notes are blanked unless the post is set to show them.
create or replace function public.pc_get_shared_post(p_id uuid)
returns setof public.pc_posts
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id, null::uuid, p.format, p.title, p.client_name, null::text, p.handle, p.avatar_url, p.location,
    p.caption, p.headline, p.description, p.cta,
    case when p.show_campaign_info then p.objective else '' end,
    case when p.show_campaign_info then p.campaign else '' end,
    case when p.show_campaign_info then p.visual_notes else '' end,
    p.show_campaign_info, p.slides, p.status, p.created_at, p.updated_at
  from public.pc_posts p
  where p.id = p_id;
$$;

create or replace function public.pc_get_post_feedback(p_id uuid)
returns setof public.pc_post_feedback
language sql
stable
security definer
set search_path = public
as $$
  select * from public.pc_post_feedback where post_id = p_id order by created_at;
$$;

create or replace function public.pc_submit_feedback(
  p_post_id uuid, p_slide_index int, p_author_name text, p_body text, p_kind text
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_kind not in ('comment','approve','changes') then
    raise exception 'invalid kind';
  end if;
  if not exists (select 1 from public.pc_posts where id = p_post_id) then
    raise exception 'post not found';
  end if;
  insert into public.pc_post_feedback (post_id, slide_index, author_name, body, kind)
  values (
    p_post_id,
    p_slide_index,
    coalesce(nullif(left(trim(p_author_name), 80), ''), 'Client'),
    left(coalesce(p_body, ''), 2000),
    p_kind
  );
  if p_kind = 'approve' then
    update public.pc_posts set status = 'approved', updated_at = now() where id = p_post_id;
  elsif p_kind = 'changes' then
    update public.pc_posts set status = 'changes_requested', updated_at = now() where id = p_post_id;
  end if;
end;
$$;

grant execute on function public.pc_get_shared_post(uuid) to anon, authenticated;
grant execute on function public.pc_get_post_feedback(uuid) to anon, authenticated;
grant execute on function public.pc_submit_feedback(uuid, int, text, text, text) to anon, authenticated;

-- Media storage ------------------------------------------------------------
-- Public bucket so review links and exports work without expiring links.
-- File paths include the post uuid plus a random suffix, so they can't be guessed.
insert into storage.buckets (id, name, public, file_size_limit)
values ('post-creator-media', 'post-creator-media', true, 52428800)
on conflict (id) do nothing;

drop policy if exists "pc staff upload media" on storage.objects;
drop policy if exists "pc staff update media" on storage.objects;
drop policy if exists "pc staff delete media" on storage.objects;
create policy "pc staff upload media" on storage.objects
  for insert to authenticated with check (bucket_id = 'post-creator-media' and public.pc_is_staff());
create policy "pc staff update media" on storage.objects
  for update to authenticated using (bucket_id = 'post-creator-media' and public.pc_is_staff());
create policy "pc staff delete media" on storage.objects
  for delete to authenticated using (bucket_id = 'post-creator-media' and public.pc_is_staff());

-- Post Creator schema. Run in a NEW Supabase project for this app (not the CC OS project).

create extension if not exists pgcrypto;

-- Posts ---------------------------------------------------------------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  format text not null default 'ig_carousel'
    check (format in ('ig_carousel','ig_feed','ig_story','ig_reels','fb_square','fb_portrait')),
  title text not null default '',
  client_name text not null default '',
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
  -- Optional, loose link to CC OS (a client or task id there). Not a foreign key on purpose.
  cc_os_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index posts_user_updated_idx on public.posts (user_id, updated_at desc);

alter table public.posts enable row level security;

create policy "Owners read their posts" on public.posts
  for select using (auth.uid() = user_id);
create policy "Owners create posts" on public.posts
  for insert with check (auth.uid() = user_id);
create policy "Owners update their posts" on public.posts
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Owners delete their posts" on public.posts
  for delete using (auth.uid() = user_id);

-- Client feedback -----------------------------------------------------
create table public.post_feedback (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  slide_index int,
  author_name text not null default 'Client',
  body text not null default '',
  kind text not null default 'comment' check (kind in ('comment','approve','changes')),
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create index post_feedback_post_idx on public.post_feedback (post_id, created_at);

alter table public.post_feedback enable row level security;

-- Owners can read and resolve feedback on their own posts. Clients never touch the table
-- directly: they go through the security-definer functions below.
create policy "Owners read feedback" on public.post_feedback
  for select using (exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()));
create policy "Owners resolve feedback" on public.post_feedback
  for update using (exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid()));

-- Library view with open-comment counts (respects posts RLS via security_invoker).
create view public.posts_with_counts with (security_invoker = true) as
  select p.*,
    (select count(*) from public.post_feedback f
      where f.post_id = p.id and f.kind <> 'approve' and not f.resolved)::int as open_comments
  from public.posts p;

-- Share link: anyone with the post id (an unguessable uuid) can view it. ----
create or replace function public.get_shared_post(p_id uuid)
returns setof public.posts
language sql
security definer
set search_path = public
stable
as $$
  select
    p.id, null::uuid as user_id, p.format, p.title, p.client_name, p.handle, p.avatar_url, p.location,
    p.caption, p.headline, p.description, p.cta,
    case when p.show_campaign_info then p.objective else '' end,
    case when p.show_campaign_info then p.campaign else '' end,
    case when p.show_campaign_info then p.visual_notes else '' end,
    p.show_campaign_info, p.slides, p.status, null::text as cc_os_ref, p.created_at, p.updated_at
  from public.posts p
  where p.id = p_id;
$$;

create or replace function public.get_post_feedback(p_id uuid)
returns setof public.post_feedback
language sql
security definer
set search_path = public
stable
as $$
  select * from public.post_feedback where post_id = p_id order by created_at;
$$;

create or replace function public.submit_feedback(
  p_post_id uuid,
  p_slide_index int,
  p_author_name text,
  p_body text,
  p_kind text
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_kind not in ('comment','approve','changes') then
    raise exception 'invalid kind';
  end if;
  if not exists (select 1 from public.posts where id = p_post_id) then
    raise exception 'post not found';
  end if;
  insert into public.post_feedback (post_id, slide_index, author_name, body, kind)
  values (
    p_post_id,
    p_slide_index,
    coalesce(nullif(left(trim(p_author_name), 80), ''), 'Client'),
    left(coalesce(p_body, ''), 2000),
    p_kind
  );
  if p_kind = 'approve' then
    update public.posts set status = 'approved', updated_at = now() where id = p_post_id;
  elsif p_kind = 'changes' then
    update public.posts set status = 'changes_requested', updated_at = now() where id = p_post_id;
  end if;
end;
$$;

grant execute on function public.get_shared_post(uuid) to anon, authenticated;
grant execute on function public.get_post_feedback(uuid) to anon, authenticated;
grant execute on function public.submit_feedback(uuid, int, text, text, text) to anon, authenticated;

-- Media storage ---------------------------------------------------------
-- Public bucket so review links and exports work without expiring signed URLs.
-- File paths include the post uuid plus a random suffix, so they can't be guessed.
insert into storage.buckets (id, name, public, file_size_limit)
values ('post-media', 'post-media', true, 52428800)
on conflict (id) do nothing;

create policy "Users upload to their own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users update their own files" on storage.objects
  for update to authenticated
  using (bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete their own files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text);

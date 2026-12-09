-- 0002_board_core: 글·댓글 + 인덱스 + RLS + 집계/속도 제한 트리거

create table public.board_posts (
  id bigint generated always as identity primary key,
  author_id uuid not null references public.profiles (id) on delete cascade,
  category text not null check (category in ('question', 'prompt', 'tips', 'showcase', 'chat', 'notice')),
  title text not null,
  body text not null check (char_length(body) between 10 and 5000),
  prompt_block text check (prompt_block is null or char_length(prompt_block) <= 5000),
  pinned boolean not null default false,
  views integer not null default 0 check (views >= 0),
  likes_count integer not null default 0 check (likes_count >= 0),
  comment_count integer not null default 0 check (comment_count >= 0),
  status text not null default 'visible' check (status in ('visible', 'hidden', 'deleted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- 작성 폼은 80자, 운영 공지는 120자까지
  constraint board_posts_title_length check (
    char_length(title) >= 2 and char_length(title) <= case when category = 'notice' then 120 else 80 end
  )
);

create table public.board_comments (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.board_posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  parent_id bigint references public.board_comments (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  likes_count integer not null default 0 check (likes_count >= 0),
  status text not null default 'visible' check (status in ('visible', 'hidden', 'deleted')),
  created_at timestamptz not null default now()
);

-- 목록(분류·최신/인기/댓글순)과 상세 쿼리용. 숨김·삭제 글은 인덱스에 넣지 않는다.
create index board_posts_category_created_idx on public.board_posts (category, created_at desc) where status = 'visible';
create index board_posts_created_idx on public.board_posts (created_at desc) where status = 'visible';
create index board_posts_popular_idx on public.board_posts (likes_count desc, created_at desc) where status = 'visible';
create index board_posts_comments_idx on public.board_posts (comment_count desc, created_at desc) where status = 'visible';
create index board_posts_author_idx on public.board_posts (author_id);
create index board_comments_post_created_idx on public.board_comments (post_id, created_at);
create index board_comments_author_idx on public.board_comments (author_id);
create index board_comments_parent_idx on public.board_comments (parent_id) where parent_id is not null;

alter table public.board_posts enable row level security;
alter table public.board_comments enable row level security;

-- 기본 권한을 걷고 필요한 열만 연다. 집계·status·pinned는 사용자가 직접 쓰지 못한다.
revoke all on table public.board_posts from anon, authenticated;
revoke all on table public.board_comments from anon, authenticated;
grant select on public.board_posts to anon, authenticated;
grant select on public.board_comments to anon, authenticated;
grant insert (author_id, category, title, body, prompt_block) on public.board_posts to authenticated;
grant update (title, body, prompt_block, status) on public.board_posts to authenticated;
grant insert (post_id, author_id, parent_id, body) on public.board_comments to authenticated;
grant update (status) on public.board_comments to authenticated;

-- 읽기는 누구나, 보이는 글만
create policy "board_posts_select_visible" on public.board_posts
  for select to anon, authenticated
  using (status = 'visible');

create policy "board_posts_insert_own" on public.board_posts
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (select private.is_email_confirmed())
    and (category <> 'notice' or (select private.is_staff()))
  );

-- 본인 글만 고치고, 상태는 visible → deleted(삭제)로만 바꿀 수 있다.
create policy "board_posts_update_own" on public.board_posts
  for update to authenticated
  using (author_id = (select auth.uid()) and status = 'visible')
  with check (author_id = (select auth.uid()) and status in ('visible', 'deleted'));

create policy "board_comments_select_visible" on public.board_comments
  for select to anon, authenticated
  using (status = 'visible');

create policy "board_comments_insert_own" on public.board_comments
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (select private.is_email_confirmed())
    and exists (select 1 from public.board_posts p where p.id = post_id and p.status = 'visible')
  );

create policy "board_comments_update_own" on public.board_comments
  for update to authenticated
  using (author_id = (select auth.uid()) and status = 'visible')
  with check (author_id = (select auth.uid()) and status in ('visible', 'deleted'));

-- updated_at 갱신
create function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.touch_updated_at() from public, anon, authenticated;

create trigger board_posts_touch_updated_at
  before update on public.board_posts
  for each row execute function private.touch_updated_at();

-- 글 쓰기 제한: 5분에 3건, 링크 3개, 같은 본문 24시간 안 반복 거부.
-- 삭제한 글도 세어야 해서 security definer로 모든 상태를 본다.
create function private.guard_post_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select role from public.profiles where id = new.author_id) not in ('moderator', 'admin') then
    if (select count(*) from public.board_posts
        where author_id = new.author_id and created_at > now() - interval '5 minutes') >= 3 then
      raise exception 'board_rate_limit_post' using errcode = 'P0001';
    end if;
    if (select count(*) from regexp_matches(new.body || ' ' || coalesce(new.prompt_block, ''), 'https?://', 'gi')) > 3 then
      raise exception 'board_too_many_links' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.board_posts
               where author_id = new.author_id and body = new.body and created_at > now() - interval '24 hours') then
      raise exception 'board_duplicate_post' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.guard_post_insert() from public, anon, authenticated;

create trigger board_posts_guard_insert
  before insert on public.board_posts
  for each row execute function private.guard_post_insert();

-- 댓글 쓰기 제한(1분에 5건) + 대댓글은 같은 글의 최상위 댓글에만(한 단계).
create function private.guard_comment_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select role from public.profiles where id = new.author_id) not in ('moderator', 'admin') then
    if (select count(*) from public.board_comments
        where author_id = new.author_id and created_at > now() - interval '1 minute') >= 5 then
      raise exception 'board_rate_limit_comment' using errcode = 'P0001';
    end if;
  end if;
  if new.parent_id is not null and not exists (
    select 1 from public.board_comments c
    where c.id = new.parent_id and c.post_id = new.post_id and c.parent_id is null and c.status = 'visible'
  ) then
    raise exception 'board_invalid_parent' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_comment_insert() from public, anon, authenticated;

create trigger board_comments_guard_insert
  before insert on public.board_comments
  for each row execute function private.guard_comment_insert();

-- 댓글 수 집계(visible 댓글만). 사용자는 board_posts.comment_count를 직접 쓰지 못한다.
create function private.sync_comment_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.status = 'visible' then
      update public.board_posts set comment_count = comment_count + 1 where id = new.post_id;
    end if;
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    if old.status = 'visible' and new.status <> 'visible' then
      update public.board_posts set comment_count = greatest(comment_count - 1, 0) where id = new.post_id;
    elsif old.status <> 'visible' and new.status = 'visible' then
      update public.board_posts set comment_count = comment_count + 1 where id = new.post_id;
    end if;
  end if;
  return null;
end;
$$;
revoke all on function private.sync_comment_count() from public, anon, authenticated;

create trigger board_comments_sync_count
  after insert or update of status on public.board_comments
  for each row execute function private.sync_comment_count();

-- 0003_board_engagement: 추천·스크랩·신고 + 조회수 RPC + 분류별 글 수 함수

create table public.board_post_likes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  post_id bigint not null references public.board_posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create table public.board_comment_likes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  comment_id bigint not null references public.board_comments (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, comment_id)
);

create table public.board_scraps (
  user_id uuid not null references public.profiles (id) on delete cascade,
  post_id bigint not null references public.board_posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create table public.board_reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('post', 'comment')),
  target_id bigint not null,
  reason text not null check (reason in ('spam', 'abuse', 'inappropriate', 'privacy', 'other')),
  detail text check (detail is null or char_length(detail) <= 300),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);

-- 외래키 인덱스(복합 PK의 앞 열은 이미 인덱스가 있다)
create index board_post_likes_post_idx on public.board_post_likes (post_id);
create index board_comment_likes_comment_idx on public.board_comment_likes (comment_id);
create index board_scraps_post_idx on public.board_scraps (post_id);
create index board_reports_status_idx on public.board_reports (status, created_at desc);

alter table public.board_post_likes enable row level security;
alter table public.board_comment_likes enable row level security;
alter table public.board_scraps enable row level security;
alter table public.board_reports enable row level security;

revoke all on table public.board_post_likes from anon, authenticated;
revoke all on table public.board_comment_likes from anon, authenticated;
revoke all on table public.board_scraps from anon, authenticated;
revoke all on table public.board_reports from anon, authenticated;
grant select, insert, delete on public.board_post_likes to authenticated;
grant select, insert, delete on public.board_comment_likes to authenticated;
grant select, insert, delete on public.board_scraps to authenticated;
grant select on public.board_reports to authenticated;
grant insert (reporter_id, target_type, target_id, reason, detail) on public.board_reports to authenticated;
grant update (status) on public.board_reports to authenticated;

-- 추천·스크랩: 본인 행만 보고, 넣고, 지운다(= 취소). 개수는 트리거가 센다.
create policy "post_likes_select_own" on public.board_post_likes
  for select to authenticated using (user_id = (select auth.uid()));
create policy "post_likes_insert_own" on public.board_post_likes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.is_email_confirmed())
    and exists (select 1 from public.board_posts p where p.id = post_id and p.status = 'visible')
  );
create policy "post_likes_delete_own" on public.board_post_likes
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "comment_likes_select_own" on public.board_comment_likes
  for select to authenticated using (user_id = (select auth.uid()));
create policy "comment_likes_insert_own" on public.board_comment_likes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.is_email_confirmed())
    and exists (select 1 from public.board_comments c where c.id = comment_id and c.status = 'visible')
  );
create policy "comment_likes_delete_own" on public.board_comment_likes
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "scraps_select_own" on public.board_scraps
  for select to authenticated using (user_id = (select auth.uid()));
create policy "scraps_insert_own" on public.board_scraps
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.is_email_confirmed())
    and exists (select 1 from public.board_posts p where p.id = post_id and p.status = 'visible')
  );
create policy "scraps_delete_own" on public.board_scraps
  for delete to authenticated using (user_id = (select auth.uid()));

-- 신고: 넣기는 로그인 사용자, 보기는 본인 것과 운영자, 상태 변경은 운영자만.
create policy "reports_select_own_or_staff" on public.board_reports
  for select to authenticated
  using (reporter_id = (select auth.uid()) or (select private.is_staff()));
create policy "reports_insert_own" on public.board_reports
  for insert to authenticated
  with check (
    reporter_id = (select auth.uid())
    and status = 'open'
    and (select private.is_email_confirmed())
  );
create policy "reports_update_staff" on public.board_reports
  for update to authenticated
  using ((select private.is_staff()))
  with check ((select private.is_staff()));

-- 추천 개수 집계. 글·댓글의 likes_count는 사용자가 직접 쓰지 못한다.
create function private.sync_post_like_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.board_posts set likes_count = likes_count + 1 where id = new.post_id;
  elsif tg_op = 'DELETE' then
    update public.board_posts set likes_count = greatest(likes_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end;
$$;
revoke all on function private.sync_post_like_count() from public, anon, authenticated;

create trigger board_post_likes_sync
  after insert or delete on public.board_post_likes
  for each row execute function private.sync_post_like_count();

create function private.sync_comment_like_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.board_comments set likes_count = likes_count + 1 where id = new.comment_id;
  elsif tg_op = 'DELETE' then
    update public.board_comments set likes_count = greatest(likes_count - 1, 0) where id = old.comment_id;
  end if;
  return null;
end;
$$;
revoke all on function private.sync_comment_like_count() from public, anon, authenticated;

create trigger board_comment_likes_sync
  after insert or delete on public.board_comment_likes
  for each row execute function private.sync_comment_like_count();

-- 신고 제한(1시간 10건)과 대상 확인
create function private.guard_report_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.board_reports
      where reporter_id = new.reporter_id and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'board_rate_limit_report' using errcode = 'P0001';
  end if;
  if new.target_type = 'post' and not exists (select 1 from public.board_posts where id = new.target_id) then
    raise exception 'board_report_target_missing' using errcode = 'P0001';
  end if;
  if new.target_type = 'comment' and not exists (select 1 from public.board_comments where id = new.target_id) then
    raise exception 'board_report_target_missing' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_report_insert() from public, anon, authenticated;

create trigger board_reports_guard_insert
  before insert on public.board_reports
  for each row execute function private.guard_report_insert();

-- 조회수 +1. 사용자는 views 열을 직접 못 쓰므로 security definer 함수로만 올린다.
-- 같은 사람의 새로고침 폭주는 앱이 쿠키로 하루 1회만 부르게 막는다(대략치).
create function public.increment_post_views(p_post_id bigint)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.board_posts set views = views + 1 where id = p_post_id and status = 'visible';
$$;
revoke all on function public.increment_post_views(bigint) from public;
grant execute on function public.increment_post_views(bigint) to anon, authenticated;

-- 분류별 글 수(공지 제외). security invoker라 RLS가 그대로 적용된다(숨김·삭제 글은 세지 않음).
create function public.board_category_counts()
returns table (category text, total bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select p.category, count(*) as total
  from public.board_posts p
  where p.status = 'visible' and p.category <> 'notice'
  group by p.category;
$$;
grant execute on function public.board_category_counts() to anon, authenticated;

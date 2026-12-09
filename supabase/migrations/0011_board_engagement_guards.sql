-- 0011_board_engagement_guards: 감사 S-09b(추천·스크랩 속도 제한)·S-09d(수정 시 이메일 재확인)
-- (요청서의 파일명은 0007이었으나 0007_admin_core가 이미 있어 다음 빈 번호를 쓴다.)
-- 추가적·멱등적 변경만 한다(create table if not exists / create or replace / drop trigger if exists + create / alter policy).

-- ── 1) 추천·스크랩 속도 제한: 사용자·종류별 분당 30회 ─────────────────────
-- 근거: 사람이 손으로 누르면 분당 30회(2초에 1번)도 넘기 어렵고, 자동화로 추천/취소를 반복하면 likes_count 트리거가
-- 쓰기를 증폭시키므로 상한이 필요하다. 신고 가드(시간당 10)처럼 insert 트리거로 막는다.
-- 추천/취소 토글은 취소 때 행이 지워져 '현재 행 수'로는 셀 수 없으므로, 지워지지 않는 이벤트 기록(private.engagement_events)을 쓴다.
-- 종류: 글 추천·댓글 추천·스크랩을 각각 센다. 운영자(moderator/admin)는 면제한다.
create table if not exists private.engagement_events (
  user_id uuid not null,
  kind text not null,
  created_at timestamptz not null default now()
);
create index if not exists engagement_events_user_kind_idx on private.engagement_events (user_id, kind, created_at desc);

-- 정책을 만들지 않으므로 API 역할은 읽기·쓰기 모두 불가(security definer 트리거만 쓴다).
alter table private.engagement_events enable row level security;
revoke all on table private.engagement_events from public, anon, authenticated;

create or replace function private.guard_engagement_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_per_minute constant integer := 30;
begin
  if coalesce((select role from public.profiles where id = new.user_id), 'member') not in ('moderator', 'admin') then
    if (select count(*) from private.engagement_events
        where user_id = new.user_id and kind = tg_table_name and created_at > now() - interval '1 minute') >= c_per_minute then
      raise exception 'board_rate_limit_engagement' using errcode = 'P0001';
    end if;
    insert into private.engagement_events (user_id, kind) values (new.user_id, tg_table_name);
    -- 오래된 기록은 가끔 지운다.
    if random() < 0.02 then
      delete from private.engagement_events where created_at < now() - interval '1 hour';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.guard_engagement_insert() from public, anon, authenticated;

drop trigger if exists board_post_likes_guard_insert on public.board_post_likes;
create trigger board_post_likes_guard_insert
  before insert on public.board_post_likes
  for each row execute function private.guard_engagement_insert();

drop trigger if exists board_comment_likes_guard_insert on public.board_comment_likes;
create trigger board_comment_likes_guard_insert
  before insert on public.board_comment_likes
  for each row execute function private.guard_engagement_insert();

drop trigger if exists board_scraps_guard_insert on public.board_scraps;
create trigger board_scraps_guard_insert
  before insert on public.board_scraps
  for each row execute function private.guard_engagement_insert();

-- ── 2) 글·댓글 수정(UPDATE)에도 이메일 인증 확인 ──────────────────────────
-- insert 정책과 같은 조건을 맞춘다. 본인 소프트 삭제는 RPC(0010, security definer)로 하므로 이 정책과 충돌하지 않는다.
alter policy "board_posts_update_own" on public.board_posts
  using (author_id = (select auth.uid()) and status = 'visible' and (select private.is_email_confirmed()))
  with check (author_id = (select auth.uid()) and status in ('visible', 'deleted') and (select private.is_email_confirmed()));

alter policy "board_comments_update_own" on public.board_comments
  using (author_id = (select auth.uid()) and status = 'visible' and (select private.is_email_confirmed()))
  with check (author_id = (select auth.uid()) and status in ('visible', 'deleted') and (select private.is_email_confirmed()));

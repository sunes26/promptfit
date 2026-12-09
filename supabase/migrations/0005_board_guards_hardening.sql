-- 0005_board_guards_hardening: 감사 S-08·S-09a 보완.
-- 추가적·멱등적 변경만 한다(create or replace / create trigger / enable row level security).
--  1) 글 수정(UPDATE)에도 링크 3개 제한을 적용한다(등록 후 수정으로 링크를 무제한 넣던 우회 차단).
--  2) 조회수 RPC에 글당 시간당 상한을 더하고, 상한을 넘은 호출은 카운터도 올리지 않게 한다.
--  3) private.post_view_buckets에 RLS를 켠다(정책 없음 = API 역할은 접근 불가).

-- ── 1) 링크 수 검사 공용 함수 ───────────────────────────────────────────
create or replace function private.post_link_count(p_body text, p_prompt_block text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select count(*)::integer
  from regexp_matches(coalesce(p_body, '') || ' ' || coalesce(p_prompt_block, ''), 'https?://', 'gi');
$$;
revoke all on function private.post_link_count(text, text) from public, anon, authenticated;

-- INSERT 가드: 링크 수 계산만 공용 함수로 바꾸고 나머지 동작은 0002와 같다.
create or replace function private.guard_post_insert()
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
    if private.post_link_count(new.body, new.prompt_block) > 3 then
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

-- UPDATE 가드: 본문·프롬프트가 실제로 바뀔 때만 링크 수를 본다(삭제 같은 상태 변경은 막지 않는다).
-- 같은 본문 24시간 검사와 글 쓰기 속도 제한은 자기 글 수정에서 오탐이 나므로 넣지 않는다.
create or replace function private.guard_post_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (new.body is distinct from old.body or new.prompt_block is distinct from old.prompt_block)
     and (select role from public.profiles where id = new.author_id) not in ('moderator', 'admin')
     and private.post_link_count(new.body, new.prompt_block) > 3 then
    raise exception 'board_too_many_links' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_post_update() from public, anon, authenticated;

drop trigger if exists board_posts_guard_update on public.board_posts;
create trigger board_posts_guard_update
  before update of title, body, prompt_block on public.board_posts
  for each row execute function private.guard_post_update();

-- ── 2) 조회수: 분당 + 시간당 상한 ───────────────────────────────────────
-- 조회수는 '대략치'다. IP는 앱에서 받지 못하므로 사람 구분 대신 글당 상한으로 부풀리기 한도를 낮춘다.
-- 분당 20회 상한만 있을 때 최악은 글당 하루 20 x 1,440 = 28,800회였다.
-- 시간당 60회(= 3분이면 소진)를 더하면 최악은 60 x 24 = 1,440회/일로 줄어든다.
-- 상한을 넘은 호출은 hits 카운터도 올리지 않는다(쓰기 증폭 방지). 둘 다 이 함수 안 상수라 바꾸기 쉽다.
create or replace function public.increment_post_views(p_post_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_per_minute constant integer := 20;
  c_per_hour constant integer := 60;
  v_bucket timestamptz := date_trunc('minute', now());
  v_hour_total integer;
  v_counted integer;
begin
  -- 없는 글·숨김 글은 버킷도 만들지 않는다(임의 id로 테이블이 불어나는 것 방지).
  if not exists (select 1 from public.board_posts where id = p_post_id and status = 'visible') then
    return;
  end if;

  -- 최근 1시간에 센 조회수가 상한이면 멈춘다.
  select coalesce(sum(hits), 0) into v_hour_total
  from private.post_view_buckets
  where post_id = p_post_id and bucket > now() - interval '1 hour';
  if v_hour_total >= c_per_hour then
    return;
  end if;

  -- 이번 분 카운터를 올린다. 분당 상한에 닿은 뒤에는 행을 바꾸지 않는다(returning 없음 = 건너뜀).
  insert into private.post_view_buckets as b (post_id, bucket, hits)
  values (p_post_id, v_bucket, 1)
  on conflict (post_id, bucket) do update set hits = b.hits + 1
  where b.hits < c_per_minute
  returning b.hits into v_counted;
  if v_counted is null then
    return;
  end if;

  -- 오래된 버킷은 가끔 지운다.
  if random() < 0.02 then
    delete from private.post_view_buckets where bucket < now() - interval '2 hours';
  end if;

  update public.board_posts set views = views + 1 where id = p_post_id and status = 'visible';
end;
$$;

-- ── 3) 방어 심화: 버킷 테이블 RLS ───────────────────────────────────────
-- 정책을 만들지 않으므로 anon/authenticated는 읽기·쓰기 모두 불가. security definer 함수는 테이블 소유자 권한이라 영향 없다.
alter table private.post_view_buckets enable row level security;

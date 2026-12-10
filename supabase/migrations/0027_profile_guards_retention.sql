-- 0027: 닉네임 예약어·탈퇴 닉네임 충돌, 보관기간 정리가 가드에 막히는 문제, 운영진 글 자동 숨김,
--       다른 회원의 설정 열 노출을 고친다.
-- 기존 행은 바꾸지 않는다(적용 시점 확인: 살아 있는 계정 중 예약어 닉네임 0건).

-- 1) 예약 닉네임 ------------------------------------------------------------
-- 공백·기호를 뺀 소문자 기준.
--  - 모두 금지: '탈퇴한회원…', '탈퇴회원…'(탈퇴자 표시 사칭), '회원'+16진수 6~7자(자동 닉네임 선점)
--  - 운영진이 아닐 때만 금지: 운영자·운영진·운영팀·관리자·admin·moderator·프롬핏·promptfit
create function private.is_reserved_nickname(p_nickname text, p_is_staff boolean)
returns boolean
language sql
immutable
set search_path = ''
as $$
  with n as (
    select lower(regexp_replace(coalesce(p_nickname, ''), '[^0-9A-Za-z가-힣]', '', 'g')) as v
  )
  select
    n.v like '탈퇴한회원%'
    or n.v like '탈퇴회원%'
    or n.v ~ '^회원[0-9a-f]{6,7}$'
    or (not coalesce(p_is_staff, false)
        and n.v ~ '(운영자|운영진|운영팀|관리자|admin|moderator|프롬핏|promptfit)')
  from n;
$$;
revoke all on function private.is_reserved_nickname(text, boolean) from public, anon, authenticated;

-- 겹치지 않는 자동 닉네임. 먼저 id 앞 6자리, 이미 있으면 md5에서 다시 뽑는다(최대 12자).
create function private.unique_fallback_nickname(p_prefix text, p_user_id uuid)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  hex text := replace(p_user_id::text, '-', '');
  room int := 12 - char_length(p_prefix);
  cand text := p_prefix || substr(hex, 1, least(6, room));
  i int := 0;
begin
  while exists (
    select 1 from public.profiles p
     where p.nickname = cand::extensions.citext and p.id <> p_user_id
  ) loop
    i := i + 1;
    if i > 50 then
      raise exception 'nickname_fallback_exhausted' using errcode = 'P0001';
    end if;
    cand := p_prefix || substr(md5(hex || i::text), 1, room);
  end loop;
  return cand;
end;
$$;
revoke all on function private.unique_fallback_nickname(text, uuid) from public, anon, authenticated;

create or replace function private.pick_nickname(candidate text, user_id uuid)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  trimmed text := btrim(coalesce(candidate, ''));
begin
  if char_length(trimmed) between 2 and 12
     and not private.is_reserved_nickname(trimmed, false)
     and not exists (select 1 from public.profiles p where p.nickname = trimmed::extensions.citext) then
    return trimmed;
  end if;
  return private.unique_fallback_nickname('회원', user_id);
end;
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    insert into public.profiles (id, nickname)
    values (new.id, private.pick_nickname(new.raw_user_meta_data ->> 'nickname', new.id))
    on conflict (id) do nothing;
  exception when unique_violation then
    -- 같은 순간에 같은 닉네임으로 가입한 경우: 가입을 막지 않고 겹치지 않는 임의 닉네임을 준다.
    insert into public.profiles (id, nickname)
    values (new.id, private.unique_fallback_nickname('회원', new.id))
    on conflict (id) do nothing;
  end;
  return new;
end;
$$;

-- 닉네임 변경: 30일 제한(기존) + 예약어 거절(신규). 예약어 판단의 운영진 여부는 바꾸기 전 역할로 본다.
create or replace function private.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.deleted_at is not null and old.deleted_at is null then
    new.id := old.id;
    new.created_at := old.created_at;
    return new;
  end if;
  if new.nickname is distinct from old.nickname then
    if private.is_reserved_nickname(new.nickname::text, old.role in ('moderator', 'admin')) then
      raise exception 'nickname_reserved' using errcode = 'P0001';
    end if;
    if old.nickname_changed_at is not null
       and old.nickname_changed_at > now() - interval '30 days' then
      raise exception 'nickname_change_too_soon' using errcode = 'P0001';
    end if;
    new.nickname_changed_at := now();
  end if;
  if not (
    coalesce(current_setting('private.allow_role_change', true), '') = 'on'
    and current_user not in ('authenticated', 'anon', 'authenticator')
  ) then
    new.role := old.role;
  end if;
  new.id := old.id;
  new.created_at := old.created_at;
  new.deleted_at := old.deleted_at;
  return new;
end;
$$;

-- 탈퇴: 익명 닉네임이 다른 행과 겹쳐도 탈퇴가 실패하지 않게 한다.
create or replace function private.handle_user_deleted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.board_post_likes where user_id = old.id;
  delete from public.board_comment_likes where user_id = old.id;
  delete from public.board_scraps where user_id = old.id;
  update public.profiles
     set nickname = private.unique_fallback_nickname('탈퇴한회원', old.id),
         nickname_changed_at = null,
         role = 'member',
         notify_news = false,
         notify_content = false,
         notify_comment = false,
         deleted_at = now()
   where id = old.id;
  return old;
end;
$$;

-- 2) 보관기간 정리는 글쓰기 스위치·금칙어 가드를 거치지 않는다 -------------------
-- 표시는 트랜잭션 안에서만 켜지는 설정값이다. API(PostgREST)로는 이 값을 바꿀 수 없다.
create function private.in_retention_purge()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(current_setting('private.retention_purge', true), '') = 'on';
$$;
revoke all on function private.in_retention_purge() from public, anon, authenticated;

create or replace function private.guard_board_write_open()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.in_retention_purge() then
    return new;
  end if;
  if not private.feature_enabled('board_write') and not private.is_staff_id(new.author_id) then
    raise exception 'board_write_closed' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create or replace function private.guard_banned_words()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  content text;
begin
  if private.in_retention_purge() then
    return new;
  end if;
  if tg_table_name = 'board_posts' then
    content := concat_ws(chr(1), new.title, new.body, new.prompt_block);
  else
    content := new.body;
  end if;
  if not private.is_staff_id(new.author_id) and private.has_banned_word(content, 'block') then
    raise exception 'board_banned_word' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- 글·댓글 정리가 실패해도 나머지 파기(신고·제재·문의·감사 로그)는 계속한다. 실패는 결과와 감사 로그에 남긴다.
create or replace function private.run_retention_purge()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  n_posts integer := 0;
  n_comments integer := 0;
  n_reports integer;
  n_sanctions integer;
  n_contact integer;
  n_errors integer;
  n_requests integer;
  n_audit integer;
  failures jsonb := '[]'::jsonb;
  result jsonb;
begin
  perform set_config('private.retention_purge', 'on', true);

  begin
    update public.board_posts
       set title = '삭제된 글', body = '삭제된 글입니다. 보관 기간이 지나 내용을 지웠어요.', prompt_block = null, purged_at = now()
     where status = 'deleted' and purged_at is null and deleted_at < now() - interval '30 days';
    get diagnostics n_posts = row_count;
  exception when others then
    failures := failures || jsonb_build_object('step', 'posts', 'error', sqlerrm);
  end;

  begin
    update public.board_comments
       set body = '삭제된 댓글', purged_at = now()
     where status = 'deleted' and purged_at is null and deleted_at < now() - interval '30 days';
    get diagnostics n_comments = row_count;
  exception when others then
    failures := failures || jsonb_build_object('step', 'comments', 'error', sqlerrm);
  end;

  perform set_config('private.retention_purge', 'off', true);

  delete from public.board_reports
   where created_at < now() - interval '1 year';
  get diagnostics n_reports = row_count;

  delete from public.user_sanctions
   where kind <> 'role_change' and created_at < now() - interval '1 year';
  get diagnostics n_sanctions = row_count;

  update public.contact_messages
     set body = '(보관 기간이 지나 내용을 지웠어요)', reply_email = null
   where created_at < now() - interval '90 days'
     and (reply_email is not null or body <> '(보관 기간이 지나 내용을 지웠어요)');
  get diagnostics n_contact = row_count;

  delete from public.error_reports
   where created_at < now() - interval '1 year';
  get diagnostics n_errors = row_count;

  delete from public.course_requests
   where created_at < now() - interval '1 year';
  get diagnostics n_requests = row_count;

  delete from public.admin_audit_logs
   where created_at < now() - interval '1 year';
  get diagnostics n_audit = row_count;

  result := jsonb_build_object(
    'posts', n_posts, 'comments', n_comments, 'reports', n_reports, 'sanctions', n_sanctions,
    'contact', n_contact, 'error_reports', n_errors, 'course_requests', n_requests, 'audit_logs', n_audit
  );
  if jsonb_array_length(failures) > 0 then
    result := result || jsonb_build_object('failures', failures);
  end if;

  if n_posts + n_comments + n_reports + n_sanctions + n_contact + n_errors + n_requests + n_audit > 0
     or jsonb_array_length(failures) > 0 then
    insert into public.admin_audit_logs (actor_id, action, target_type, target_id, after, note)
    values (null, 'retention.purge', 'system', 'retention', result,
            case when jsonb_array_length(failures) > 0
              then '보관 기간이 지난 데이터 자동 정리(일부 실패)'
              else '보관 기간이 지난 데이터 자동 정리' end);
  end if;
  return result;
end;
$$;

-- 3) 신고 3명 자동 숨김: 운영진 글·댓글과 공지는 숨기지 않는다(신고는 남아 신고함에서 검토) ----
create or replace function private.auto_hide_on_report()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  last_restore timestamptz;
  qualified integer;
  cur text;
  v_author uuid;
  v_category text;
begin
  if new.target_type = 'post' then
    select p.author_id, p.category into v_author, v_category
      from public.board_posts p where p.id = new.target_id;
  else
    select c.author_id into v_author
      from public.board_comments c where c.id = new.target_id;
  end if;
  if v_category = 'notice' or private.is_staff_id(v_author) then
    return null;
  end if;

  select max(a.created_at) into last_restore
    from public.admin_audit_logs a
   where a.target_type = new.target_type
     and a.target_id = new.target_id::text
     and a.action in ('post.set_status', 'comment.set_status')
     and a.after ->> 'status' = 'visible';

  select count(distinct r.reporter_id)::integer into qualified
    from public.board_reports r
    join public.profiles pr on pr.id = r.reporter_id
   where r.target_type = new.target_type
     and r.target_id = new.target_id
     and r.status <> 'dismissed'
     and r.created_at > coalesce(last_restore, '-infinity'::timestamptz)
     and pr.created_at <= r.created_at - interval '24 hours'
     and r.reporter_id is distinct from v_author;

  if qualified < 3 then
    return null;
  end if;

  if new.target_type = 'post' then
    select status into cur from public.board_posts where id = new.target_id;
    if cur = 'visible' then
      update public.board_posts set status = 'hidden' where id = new.target_id;
      perform private.write_audit_system('post.auto_hide', 'post', new.target_id::text,
        jsonb_build_object('status', 'visible'), jsonb_build_object('status', 'hidden'), '서로 다른 3명 신고');
    end if;
  else
    select status into cur from public.board_comments where id = new.target_id;
    if cur = 'visible' then
      update public.board_comments set status = 'hidden' where id = new.target_id;
      perform private.write_audit_system('comment.auto_hide', 'comment', new.target_id::text,
        jsonb_build_object('status', 'visible'), jsonb_build_object('status', 'hidden'), '서로 다른 3명 신고');
    end if;
  end if;
  return null;
end;
$$;

-- 4) 설정 열은 본인만 읽는다 ---------------------------------------------------
-- 다른 회원의 알림 설정·닉네임 변경 시각이 보이지 않게 열 권한을 거두고, 본인 행만 돌려주는 함수를 연다.
revoke select (nickname_changed_at, notify_news, notify_content, notify_comment)
  on public.profiles from authenticated;

create function private.my_profile_settings()
returns table (
  nickname text,
  nickname_changed_at timestamptz,
  notify_news boolean,
  notify_content boolean,
  notify_comment boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.nickname::text, p.nickname_changed_at, p.notify_news, p.notify_content, p.notify_comment
    from public.profiles p
   where p.id = (select auth.uid());
$$;
revoke all on function private.my_profile_settings() from public, anon;
grant execute on function private.my_profile_settings() to authenticated;

-- API(PostgREST)로 노출되는 얇은 래퍼(0010과 같은 방식).
create function public.my_profile_settings()
returns table (
  nickname text,
  nickname_changed_at timestamptz,
  notify_news boolean,
  notify_content boolean,
  notify_comment boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.my_profile_settings();
$$;
revoke all on function public.my_profile_settings() from public, anon;
grant execute on function public.my_profile_settings() to authenticated;

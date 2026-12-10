-- 0025: 사이트 설정(공지 배너·기능 스위치)과 금칙어. 설정·금칙어 변경은 admin만, 모두 감사 로그.
-- site_settings·banned_words 테이블은 0012에 있다.

-- ===== 기능 스위치 =====
-- 설정이 없거나 값이 이상하면 켜진 것으로 본다(false를 명시했을 때만 끈다).
create function private.feature_enabled(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select s.value ->> p_name from public.site_settings s where s.key = 'features'), 'true') <> 'false';
$$;
revoke all on function private.feature_enabled(text) from public, anon, authenticated;

create function private.is_staff_id(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = p_user_id and role in ('moderator', 'admin'));
$$;
revoke all on function private.is_staff_id(uuid) from public, anon, authenticated;

-- 게시판 글쓰기 끔: 새 글·댓글과 내용 수정을 막는다(삭제는 가능, 운영진 제외).
create function private.guard_board_write_open()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.feature_enabled('board_write') and not private.is_staff_id(new.author_id) then
    raise exception 'board_write_closed' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_board_write_open() from public, anon, authenticated;
create trigger board_posts_guard_open
  before insert or update of title, body, prompt_block on public.board_posts
  for each row execute function private.guard_board_write_open();
create trigger board_comments_guard_open
  before insert or update of body on public.board_comments
  for each row execute function private.guard_board_write_open();

-- 접수함 끔: 서버(service_role) insert도 막는다. 트리거 인자가 스위치 이름.
create function private.guard_inbox_open()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.feature_enabled(tg_argv[0]) then
    raise exception 'feature_disabled' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_inbox_open() from public, anon, authenticated;
create trigger error_reports_guard_open
  before insert on public.error_reports
  for each row execute function private.guard_inbox_open('error_reports');
create trigger course_requests_guard_open
  before insert on public.course_requests
  for each row execute function private.guard_inbox_open('course_requests');
create trigger contact_messages_guard_open
  before insert on public.contact_messages
  for each row execute function private.guard_inbox_open('contact_form');

-- 새 회원 가입 끔: 계정 생성(이메일·소셜) 자체를 막는다. 기존 회원 로그인은 영향 없음.
create function private.guard_signup_open()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  closed boolean := false;
begin
  -- 설정을 읽다가 무슨 오류가 나도 가입은 막지 않는다(fail-open).
  begin
    closed := not private.feature_enabled('signup');
  exception when others then
    closed := false;
  end;
  if closed then
    raise exception 'signup_closed' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_signup_open() from public, anon, authenticated;
create trigger auth_users_guard_signup_open
  before insert on auth.users
  for each row execute function private.guard_signup_open();

-- ===== 금칙어 =====
-- 비교는 대소문자·띄어쓰기(보이지 않는 공백 포함)를 무시한다.
create function private.normalize_text(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select lower(regexp_replace(coalesce(p_text, ''), '[\s ​-‍⁠　﻿]+', '', 'g'));
$$;
revoke all on function private.normalize_text(text) from public, anon, authenticated;

create function private.has_banned_word(p_text text, p_mode text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.banned_words w
     where w.mode = p_mode
       and private.normalize_text(w.pattern) <> ''
       and strpos(private.normalize_text(p_text), private.normalize_text(w.pattern)) > 0
  );
$$;
revoke all on function private.has_banned_word(text, text) from public, anon, authenticated;

-- 'block': 저장 자체를 거절한다. 어떤 단어인지는 알려 주지 않는다.
create function private.guard_banned_words()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  content text;
begin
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
revoke all on function private.guard_banned_words() from public, anon, authenticated;
create trigger board_posts_guard_banned_words
  before insert or update of title, body, prompt_block on public.board_posts
  for each row execute function private.guard_banned_words();
create trigger board_comments_guard_banned_words
  before insert or update of body on public.board_comments
  for each row execute function private.guard_banned_words();

-- 'flag'(자동 숨김): 저장한 뒤 숨긴다. after 트리거라 insert ... returning 은 그대로 성공한다.
create function private.hide_flagged_content()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  content text;
  kind text;
begin
  if tg_table_name = 'board_posts' then
    content := concat_ws(chr(1), new.title, new.body, new.prompt_block);
    kind := 'post';
  else
    content := new.body;
    kind := 'comment';
  end if;
  if new.status <> 'visible' or private.is_staff_id(new.author_id) or not private.has_banned_word(content, 'flag') then
    return null;
  end if;
  if kind = 'post' then
    update public.board_posts set status = 'hidden' where id = new.id;
  else
    update public.board_comments set status = 'hidden' where id = new.id;
  end if;
  -- 사람이 한 조치가 아니므로 actor 없이 남긴다.
  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, before, after, note)
  values (null, kind || '.auto_hide', kind, new.id::text,
          jsonb_build_object('status', 'visible'), jsonb_build_object('status', 'hidden'), '금칙어 자동 숨김');
  return null;
end;
$$;
revoke all on function private.hide_flagged_content() from public, anon, authenticated;
create trigger board_posts_hide_flagged
  after insert or update of title, body, prompt_block on public.board_posts
  for each row execute function private.hide_flagged_content();
create trigger board_comments_hide_flagged
  after insert or update of body on public.board_comments
  for each row execute function private.hide_flagged_content();

-- ===== 관리 RPC(admin만) =====
create function private.require_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_staff();
  if not (select private.is_admin()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end;
$$;
revoke all on function private.require_admin() from public, anon, authenticated;

create function private.is_setting_valid(p_key text, p_value jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  name text;
begin
  if p_value is null or jsonb_typeof(p_value) <> 'object' then
    return false;
  end if;
  if p_key = 'features' then
    for name in select jsonb_object_keys(p_value) loop
      if name not in ('board_write', 'signup', 'error_reports', 'course_requests', 'contact_form')
         or jsonb_typeof(p_value -> name) <> 'boolean' then
        return false;
      end if;
    end loop;
    return true;
  end if;
  if p_key = 'notice_banner' then
    return coalesce(
      jsonb_typeof(p_value -> 'enabled') = 'boolean'
      and jsonb_typeof(p_value -> 'text') = 'string'
      and char_length(p_value ->> 'text') <= 200
      and (p_value ->> 'enabled' = 'false' or btrim(p_value ->> 'text') <> '')
      and p_value ->> 'kind' in ('info', 'warn', 'maintenance')
      and coalesce(p_value ->> 'start', '2000-01-01') ~ '^\d{4}-\d{2}-\d{2}$'
      and coalesce(p_value ->> 'end', '2000-01-01') ~ '^\d{4}-\d{2}-\d{2}$'
      and (p_value ->> 'start' is null or p_value ->> 'end' is null or p_value ->> 'start' <= p_value ->> 'end')
    , false);
  end if;
  return false;
end;
$$;
revoke all on function private.is_setting_valid(text, jsonb) from public, anon, authenticated;

create function public.admin_set_setting(p_key text, p_value jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  prev jsonb;
begin
  perform private.require_admin();
  if not private.is_setting_valid(p_key, p_value) then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  select value into prev from public.site_settings where key = p_key for update;
  if prev = p_value then
    return;
  end if;
  insert into public.site_settings (key, value, updated_by, updated_at)
  values (p_key, p_value, (select auth.uid()), now())
  on conflict (key) do update set value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at;
  perform private.write_audit('settings.update', 'setting', p_key, prev, p_value, null);
end;
$$;
revoke all on function public.admin_set_setting(text, jsonb) from public, anon;
grant execute on function public.admin_set_setting(text, jsonb) to authenticated;

create function public.admin_add_banned_word(p_pattern text, p_mode text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  word text := btrim(coalesce(p_pattern, ''));
  norm text;
  new_id bigint;
begin
  perform private.require_admin();
  norm := private.normalize_text(word);
  -- 한 글자는 정상 글까지 막으므로 받지 않는다.
  if char_length(norm) < 2 or char_length(word) > 100 or p_mode is null or p_mode not in ('block', 'flag') then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  if (select count(*) from public.banned_words) >= 500 then
    raise exception 'too_many_words' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.banned_words w where private.normalize_text(w.pattern) = norm) then
    raise exception 'duplicate_word' using errcode = 'P0001';
  end if;
  insert into public.banned_words (pattern, mode, created_by)
  values (word, p_mode, (select auth.uid()))
  returning id into new_id;
  perform private.write_audit('banned_word.add', 'banned_word', new_id::text, null,
                              jsonb_build_object('pattern', word, 'mode', p_mode), null);
  return new_id;
end;
$$;
revoke all on function public.admin_add_banned_word(text, text) from public, anon;
grant execute on function public.admin_add_banned_word(text, text) to authenticated;

create function public.admin_remove_banned_word(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  gone record;
begin
  perform private.require_admin();
  delete from public.banned_words where id = p_id returning pattern, mode into gone;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  perform private.write_audit('banned_word.remove', 'banned_word', p_id::text,
                              jsonb_build_object('pattern', gone.pattern, 'mode', gone.mode), null, null);
end;
$$;
revoke all on function public.admin_remove_banned_word(bigint) from public, anon;
grant execute on function public.admin_remove_banned_word(bigint) to authenticated;

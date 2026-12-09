-- 0006_account_settings: 알림 설정 + 회원 탈퇴(글·댓글은 '탈퇴한 회원'으로 남긴다)
-- 추가·완화만 하는 변경이다. 기존 데이터는 지우지 않는다.

-- 1) 알림 설정. 메일 수신은 동의가 있어야 하므로 모두 꺼진 채로 시작한다.
alter table public.profiles
  add column notify_news boolean not null default false,
  add column notify_content boolean not null default false,
  add column notify_comment boolean not null default false,
  add column deleted_at timestamptz;

grant select (notify_news, notify_content, notify_comment) on public.profiles to authenticated;
grant update (notify_news, notify_content, notify_comment) on public.profiles to authenticated;

-- 2) 탈퇴해도 프로필 행은 남긴다(글·댓글이 연쇄로 지워지지 않게).
--    계정(auth.users)이 지워지면 아래 트리거가 프로필을 익명 처리한다.
alter table public.profiles drop constraint profiles_id_fkey;

-- 3) 닉네임 변경 가드: 탈퇴 처리(deleted_at 채움)는 30일 제한과 role 고정에 걸리지 않게 먼저 통과시킨다.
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
    if old.nickname_changed_at is not null
       and old.nickname_changed_at > now() - interval '30 days' then
      raise exception 'nickname_change_too_soon' using errcode = 'P0001';
    end if;
    new.nickname_changed_at := now();
  end if;
  -- 어떤 경로로 와도 role·id·가입 시각·탈퇴 시각은 바뀌지 않는다.
  new.role := old.role;
  new.id := old.id;
  new.created_at := old.created_at;
  new.deleted_at := old.deleted_at;
  return new;
end;
$$;

-- 4) 계정이 지워지면: 추천·스크랩은 지우고, 프로필은 '탈퇴한회원xxxxxx'로 바꿔 글·댓글 작성자 자리에 남긴다.
create function private.handle_user_deleted()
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
     set nickname = '탈퇴한회원' || substr(replace(old.id::text, '-', ''), 1, 6),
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
revoke all on function private.handle_user_deleted() from public, anon, authenticated;

create trigger on_auth_user_deleted
  after delete on auth.users
  for each row execute function private.handle_user_deleted();

-- 0001_profiles: 프로필(닉네임·역할) + 가입 트리거 + 기존 가입자 backfill + RLS
-- 추가만 하는 변경이다(기존 데이터를 지우거나 바꾸지 않는다).

create extension if not exists citext with schema extensions;

-- API에 노출하지 않는 내부 함수용 스키마. PostgREST(`public`만 노출)로는 부를 수 없다.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname extensions.citext not null unique,
  nickname_changed_at timestamptz,
  role text not null default 'member' check (role in ('member', 'moderator', 'admin')),
  created_at timestamptz not null default now(),
  constraint profiles_nickname_length check (char_length(nickname::text) between 2 and 12)
);

alter table public.profiles enable row level security;

-- 새 테이블은 anon/authenticated에 기본 권한이 붙으므로 먼저 모두 걷고 필요한 것만 연다.
revoke all on table public.profiles from anon, authenticated;
grant select (id, nickname) on public.profiles to anon;
grant select (id, nickname, nickname_changed_at) on public.profiles to authenticated;
grant update (nickname) on public.profiles to authenticated;

create policy "profiles_select_all" on public.profiles
  for select to anon, authenticated
  using (true);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- 운영자 여부. 정책에서 쓰며 security definer라 profiles RLS를 우회해 role을 읽는다.
create function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role in ('moderator', 'admin')
  );
$$;
revoke all on function private.is_staff() from public, anon;
grant execute on function private.is_staff() to authenticated;

-- 이메일 인증을 마친 계정인지(대시보드 설정과 무관하게 DB에서 한 번 더 막는다).
create function private.is_email_confirmed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.users u
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
  );
$$;
revoke all on function private.is_email_confirmed() from public, anon;
grant execute on function private.is_email_confirmed() to authenticated;

-- 닉네임 후보를 정한다. 비었거나 길이가 맞지 않거나 이미 쓰는 이름이면 임의 닉네임으로 바꾼다.
create function private.pick_nickname(candidate text, user_id uuid)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  trimmed text := btrim(coalesce(candidate, ''));
begin
  if char_length(trimmed) between 2 and 12
     and not exists (select 1 from public.profiles p where p.nickname = trimmed::extensions.citext) then
    return trimmed;
  end if;
  return '회원' || substr(replace(user_id::text, '-', ''), 1, 6);
end;
$$;
revoke all on function private.pick_nickname(text, uuid) from public, anon, authenticated;

-- 가입하면 프로필을 만든다.
create function private.handle_new_user()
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
    -- 같은 순간에 같은 닉네임으로 가입한 경우: 가입을 막지 않고 임의 닉네임을 준다.
    insert into public.profiles (id, nickname)
    values (new.id, '회원' || substr(replace(new.id::text, '-', ''), 1, 6))
    on conflict (id) do nothing;
  end;
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- 닉네임은 30일에 1회만 바꾼다. 가입 때 정한 닉네임은 횟수에 세지 않는다.
create function private.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.nickname is distinct from old.nickname then
    if old.nickname_changed_at is not null
       and old.nickname_changed_at > now() - interval '30 days' then
      raise exception 'nickname_change_too_soon' using errcode = 'P0001';
    end if;
    new.nickname_changed_at := now();
  end if;
  -- 어떤 경로로 와도 role·id·가입 시각은 바뀌지 않는다.
  new.role := old.role;
  new.id := old.id;
  new.created_at := old.created_at;
  return new;
end;
$$;
revoke all on function private.guard_profile_update() from public, anon, authenticated;

create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function private.guard_profile_update();

-- 이미 가입한 사용자에게도 프로필을 만든다.
-- 한 줄씩 넣어서, 같은 닉네임이 겹쳐도 뒤에 온 사람은 임의 닉네임을 받는다.
do $$
declare
  u record;
begin
  for u in select id, raw_user_meta_data from auth.users order by created_at loop
    insert into public.profiles (id, nickname)
    values (u.id, private.pick_nickname(u.raw_user_meta_data ->> 'nickname', u.id))
    on conflict (id) do nothing;
  end loop;
end;
$$;

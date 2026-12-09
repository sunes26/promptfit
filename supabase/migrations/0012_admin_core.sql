-- 0012_admin_core: 관리자 기반(admin 판별·제재 상태·제재 이력·감사 로그·사이트 설정·금칙어)
-- 추가만 하는 변경이다(기존 데이터를 지우거나 바꾸지 않는다). 설계: docs/research/admin-design.md 6.1
-- 글쓰기 정지를 글·댓글 insert 정책에 연결하는 일은 회원 관리 단계(F)에서 한다. 여기서는 열과 함수만 만든다.

-- 1) admin 판별. 정책·RPC에서 쓰며 security definer라 profiles RLS를 우회해 role을 읽는다.
create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- 2) 글쓰기 정지 상태. 로그인 차단은 auth.users ban으로 따로 한다. 사용자는 이 열을 읽거나 쓰지 못한다(열 권한을 주지 않는다).
alter table public.profiles
  add column write_banned_until timestamptz,
  add column ban_reason text;

create function private.is_write_banned()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.write_banned_until is not null
      and p.write_banned_until > now()
  );
$$;
revoke all on function private.is_write_banned() from public, anon;
grant execute on function private.is_write_banned() to authenticated;

-- 3) 제재 이력
create table public.user_sanctions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('warn', 'write_ban', 'unban', 'role_change')),
  reason text not null check (char_length(reason) between 2 and 500),
  until timestamptz,
  actor_id uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);
create index user_sanctions_user_idx on public.user_sanctions (user_id, created_at desc);
create index user_sanctions_actor_idx on public.user_sanctions (actor_id);

alter table public.user_sanctions enable row level security;
revoke all on table public.user_sanctions from anon, authenticated;
grant select on public.user_sanctions to authenticated;
create policy "sanctions_select_staff" on public.user_sanctions
  for select to authenticated using ((select private.is_staff()));
-- 쓰기는 admin_* RPC(security definer)만.

-- 4) 감사 로그. 추가 전용: update/delete 권한을 아무에게도 주지 않는다.
--    actor_id가 null이면 시스템(자동 숨김 같은 자동 처분)이다.
create table public.admin_audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id),
  action text not null,
  target_type text not null,
  target_id text not null,
  before jsonb,
  after jsonb,
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now()
);
create index admin_audit_logs_created_idx on public.admin_audit_logs (created_at desc);
create index admin_audit_logs_target_idx on public.admin_audit_logs (target_type, target_id);
create index admin_audit_logs_actor_idx on public.admin_audit_logs (actor_id, created_at desc);

alter table public.admin_audit_logs enable row level security;
revoke all on table public.admin_audit_logs from anon, authenticated;
grant select on public.admin_audit_logs to authenticated;
create policy "audit_select_admin" on public.admin_audit_logs
  for select to authenticated using ((select private.is_admin()));

-- RPC 안에서 같은 트랜잭션으로 로그를 남기는 내부 함수. 부르는 사람의 uid가 행위자가 된다.
create function private.write_audit(
  p_action text,
  p_target_type text,
  p_target_id text,
  p_before jsonb,
  p_after jsonb,
  p_note text
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, before, after, note)
  values ((select auth.uid()), p_action, p_target_type, p_target_id, p_before, p_after, p_note);
$$;
revoke all on function private.write_audit(text, text, text, jsonb, jsonb, text) from public, anon, authenticated;

-- 5) 사이트 설정(배너·기능 스위치). anon이 읽으므로 공개 값만 담는다(비밀 금지).
create table public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles (id),
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
revoke all on table public.site_settings from anon, authenticated;
grant select on public.site_settings to anon, authenticated;
create policy "settings_select_all" on public.site_settings
  for select to anon, authenticated using (true);
-- 쓰기는 admin_set_setting RPC(회원·설정 단계)만.

-- 6) 금칙어. 직접 접근은 admin만(읽기), 쓰기는 RPC.
create table public.banned_words (
  id bigint generated always as identity primary key,
  pattern text not null check (char_length(pattern) between 1 and 100),
  mode text not null check (mode in ('block', 'flag')),
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (pattern)
);
alter table public.banned_words enable row level security;
revoke all on table public.banned_words from anon, authenticated;
grant select on public.banned_words to authenticated;
create policy "banned_words_select_admin" on public.banned_words
  for select to authenticated using ((select private.is_admin()));

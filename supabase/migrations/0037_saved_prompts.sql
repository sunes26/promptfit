-- 0037: 내 프롬프트 보관함(saved_prompts). 로그인 회원이 템플릿·강의·게시판에서 저장하거나 직접 쓴 프롬프트.
--   - 비회원은 브라우저 localStorage(promptfit:vault:v1, 최대 20개)에만 두고, 로그인하면 이 표로 옮긴다(앱이 한다).
--   - 본인 행만 읽고·넣고·고치고·지운다(RLS). 서버도 회원 세션 클라이언트로만 쓴다(service_role 우회 없음).
--   - 한도: 1인 200개, 제목 120자, 본문 8,000자, 메모 500자. 앱(zod)도 같은 값으로 먼저 막는다.
--   - 개수 한도는 넣기 전 트리거가 회원별 잠금(advisory xact lock)을 잡고 센다. 동시에 여러 개를 넣어도 200을 넘지 않는다.
--   - 같은 출처(source_type + source_ref)는 회원당 한 번만 저장된다(부분 유일 인덱스). 북마크 이전·로그인 합치기를 멱등으로 만든다.
--   - original_body·출처 열은 넣을 때만 정한다(수정 권한을 주지 않는다). user_id·created_at·updated_at은 트리거가 정한다.
--   - source_href는 사이트 안 경로('/'로 시작, '//'·'/\' 아님, 공백·제어 문자 없음)만 받는다. 화면에서 링크로 쓰므로 javascript: 같은 값을 막는다.
--   - 탈퇴: auth.users 행이 지워지면 on delete cascade로 함께 지워진다.

create table public.saved_prompts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  body text not null check (char_length(body) between 1 and 8000),
  original_body text check (original_body is null or char_length(original_body) between 1 and 8000),
  source_type text not null check (source_type in ('template', 'lesson', 'board', 'custom')),
  source_ref text check (source_ref is null or char_length(source_ref) between 1 and 200),
  source_href text check (
    source_href is null
    or (
      char_length(source_href) between 1 and 300
      and source_href ~ '^/[^/\\]'
      -- 브라우저는 주소의 탭·줄바꿈을 지운다('/\t/x'가 '//x'가 된다). 공백·제어 문자를 아예 받지 않는다.
      and source_href !~ '[[:space:][:cntrl:]]'
    )
  ),
  blank_values jsonb not null default '{}'::jsonb check (
    jsonb_typeof(blank_values) = 'object' and octet_length(blank_values::text) <= 16384
  ),
  memo text not null default '' check (char_length(memo) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- 직접 쓴 것은 출처가 없고, 나머지는 출처 키가 꼭 있다.
  constraint saved_prompts_source_ref_presence check ((source_type = 'custom') = (source_ref is null))
);

comment on table public.saved_prompts is
  '내 프롬프트 보관함. 본인만 읽고 쓴다. 1인 200개. 탈퇴하면 함께 지워진다.';

create unique index saved_prompts_user_source_uidx
  on public.saved_prompts (user_id, source_type, source_ref)
  where source_ref is not null;

create index saved_prompts_user_updated_idx on public.saved_prompts (user_id, updated_at desc);

alter table public.saved_prompts enable row level security;

create policy "saved_prompts_select_own" on public.saved_prompts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "saved_prompts_insert_own" on public.saved_prompts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "saved_prompts_update_own" on public.saved_prompts
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "saved_prompts_delete_own" on public.saved_prompts
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on table public.saved_prompts from public, anon, authenticated;
grant select, delete on table public.saved_prompts to authenticated;
grant insert (user_id, title, body, original_body, source_type, source_ref, source_href, blank_values, memo)
  on table public.saved_prompts to authenticated;
grant update (title, body, blank_values, memo) on table public.saved_prompts to authenticated;
grant select, insert, update, delete on table public.saved_prompts to service_role;

-- 넣을 때: 회원별 잠금 → 개수 확인(200) → 시각 도장. 고칠 때: 주인·출처·만든 시각은 그대로, updated_at만 새로.
create function private.stamp_saved_prompt()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_count integer;
begin
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtextextended('saved_prompts:' || new.user_id::text, 0));
    -- 이미 저장한 출처를 다시 넣으면 한도보다 유일 인덱스(23505, "이미 저장됨")가 먼저 답하게 둔다.
    if new.source_ref is not null and exists (
      select 1 from public.saved_prompts
      where user_id = new.user_id and source_type = new.source_type and source_ref = new.source_ref
    ) then
      new.created_at := now();
      new.updated_at := now();
      return new;
    end if;
    select count(*) into v_count from public.saved_prompts where user_id = new.user_id;
    if v_count >= 200 then
      raise exception 'saved_prompts_limit' using errcode = 'P0001', hint = 'limit=200';
    end if;
    new.created_at := now();
  else
    new.user_id := old.user_id;
    new.source_type := old.source_type;
    new.source_ref := old.source_ref;
    new.source_href := old.source_href;
    new.original_body := old.original_body;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.stamp_saved_prompt() from public, anon, authenticated;

create trigger saved_prompts_stamp
  before insert or update on public.saved_prompts
  for each row execute function private.stamp_saved_prompt();

-- 되돌리기(롤백 시험용, 운영에서 실행하지 않는다):
--   drop trigger if exists saved_prompts_stamp on public.saved_prompts;
--   drop function if exists private.stamp_saved_prompt();
--   drop table if exists public.saved_prompts;

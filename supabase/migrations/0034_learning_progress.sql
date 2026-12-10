-- 0034: 회원 학습 기록(진도·퀴즈·연속 학습·배지·북마크)을 계정에 저장해 기기 사이에 맞춘다.
--   - 비회원은 지금처럼 브라우저 localStorage(promptfit:progress:v1)만 쓴다. 이 표는 로그인 회원만.
--   - 회원 한 명 = 한 행. data는 브라우저 저장값과 같은 모양의 JSON(검증·상한은 라우트 /api/progress가 zod로 먼저 한다).
--   - revision: 저장할 때마다 1씩 오른다(트리거가 정한다). 라우트가 "내가 본 revision일 때만 바꾸기"로
--     다른 기기가 먼저 저장했는지 알아채고, 그럴 때는 두 기록을 합친 뒤 다시 저장한다.
--   - 본인 행만 읽고 쓴다(RLS). 지우기 권한은 주지 않는다(기록 지우기는 빈 기록으로 바꾼다).
--   - 탈퇴: auth.users 행이 지워지면 on delete cascade로 함께 지워진다(0006 트리거와 무관).

create table public.learning_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{"version": 1}'::jsonb
    check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 262144),
  revision bigint not null default 1 check (revision >= 1),
  updated_at timestamptz not null default now()
);

comment on table public.learning_progress is
  '회원 학습 기록(브라우저 진도 저장값과 같은 모양). 본인만 읽고 쓴다. 탈퇴하면 함께 지워진다.';

alter table public.learning_progress enable row level security;

create policy "learning_progress_select_own" on public.learning_progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "learning_progress_insert_own" on public.learning_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "learning_progress_update_own" on public.learning_progress
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on table public.learning_progress from public, anon, authenticated;
grant select on table public.learning_progress to authenticated;
grant insert (user_id, data) on table public.learning_progress to authenticated;
grant update (data) on table public.learning_progress to authenticated;
grant select, insert, update, delete on table public.learning_progress to service_role;

-- revision·updated_at·user_id는 회원이 정하지 못한다. 넣을 때 1, 바꿀 때마다 +1.
create function private.stamp_learning_progress()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.revision := 1;
  else
    new.user_id := old.user_id;
    new.revision := old.revision + 1;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.stamp_learning_progress() from public, anon, authenticated;

create trigger learning_progress_stamp
  before insert or update on public.learning_progress
  for each row execute function private.stamp_learning_progress();

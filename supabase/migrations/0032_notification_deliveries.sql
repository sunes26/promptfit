-- 0032: 알림 메일 발송 기록(중복 방지)과 수신 동의 시각.
--   - notification_deliveries: 메일 한 통 = 한 행. dedupe_key가 같으면 다시 보내지 않는다.
--     서버(service_role)만 읽고 쓴다. 회원·비회원 API에는 열지 않는다.
--   - profiles.notify_news_agreed_at / notify_content_agreed_at: 광고성 메일 수신 동의를 켠 시각.
--     정보통신망법 제50조 제8항(2년마다 수신 동의 확인)에 대비해 남긴다. 끄면 비운다.
--   - 발송 기록은 1년 뒤 지운다(별도 cron, 기존 정리 함수는 건드리지 않는다).

-- 1) 발송 기록 ------------------------------------------------------------------
create table public.notification_deliveries (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('comment', 'news', 'content')),
  dedupe_key text not null check (char_length(dedupe_key) between 1 and 200),
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'failed', 'dry_run', 'skipped')),
  provider_message_id text check (provider_message_id is null or char_length(provider_message_id) <= 200),
  error_code text check (error_code is null or char_length(error_code) <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notification_deliveries_dedupe_key_key unique (dedupe_key)
);

comment on table public.notification_deliveries is
  '알림 메일 발송 기록. dedupe_key로 같은 메일을 두 번 보내지 않는다. service_role 전용, 1년 보관.';

create index notification_deliveries_user_kind_idx
  on public.notification_deliveries (user_id, kind, created_at desc);
create index notification_deliveries_created_at_idx
  on public.notification_deliveries (created_at);

alter table public.notification_deliveries enable row level security;
-- 정책을 만들지 않는다: anon·authenticated는 RLS로 모든 행이 막히고, 권한도 거둔다.
revoke all on table public.notification_deliveries from public, anon, authenticated;
grant select, insert, update, delete on table public.notification_deliveries to service_role;

-- 2) 수신 동의 시각 -------------------------------------------------------------
alter table public.profiles
  add column notify_news_agreed_at timestamptz,
  add column notify_content_agreed_at timestamptz;
-- 열 권한을 주지 않는다: 회원이 직접 읽거나 바꿀 수 없고, 아래 트리거만 쓴다.

-- 이미 켜 둔 회원은 지금 시각을 동의 시각으로 둔다(정확한 시각은 남아 있지 않다).
-- 트리거보다 먼저 채워야 트리거가 값을 되돌리지 않는다.
update public.profiles
   set notify_news_agreed_at = now()
 where notify_news and notify_news_agreed_at is null;
update public.profiles
   set notify_content_agreed_at = now()
 where notify_content and notify_content_agreed_at is null;

create function private.stamp_notify_agreed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.notify_news is distinct from old.notify_news then
    new.notify_news_agreed_at := case when new.notify_news then now() else null end;
  else
    new.notify_news_agreed_at := old.notify_news_agreed_at;
  end if;
  if new.notify_content is distinct from old.notify_content then
    new.notify_content_agreed_at := case when new.notify_content then now() else null end;
  else
    new.notify_content_agreed_at := old.notify_content_agreed_at;
  end if;
  return new;
end;
$$;
revoke all on function private.stamp_notify_agreed_at() from public, anon, authenticated;

create trigger profiles_stamp_notify_agreed_at
  before update on public.profiles
  for each row execute function private.stamp_notify_agreed_at();

-- 3) 1년 지난 발송 기록 정리 -----------------------------------------------------
create function private.purge_notification_deliveries()
returns integer
language sql
volatile
security definer
set search_path = ''
as $$
  with gone as (
    delete from public.notification_deliveries
     where created_at < now() - interval '1 year'
    returning 1
  )
  select count(*)::integer from gone;
$$;
revoke all on function private.purge_notification_deliveries() from public, anon, authenticated;

-- 한국 시간 새벽 4시 10분(19:10 UTC). 기존 정리 작업(19:00)과 겹치지 않게 10분 뒤.
select cron.schedule(
  'promptfit-notification-deliveries-purge',
  '10 19 * * *',
  'select private.purge_notification_deliveries()'
);

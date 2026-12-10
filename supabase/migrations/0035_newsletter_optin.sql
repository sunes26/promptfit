-- 0035: 광고성 메일 수신 동의를 하나의 기준으로 합치고, 비회원 뉴스 브리핑 구독(더블 옵트인)을 연다.
--
--   1) 기준: profiles.notify_news / notify_content (+ 0032의 *_agreed_at 트리거).
--      0028의 marketing_opt_in / marketing_agreed_at 은 값을 옮긴 뒤 지운다.
--      가입 화면의 '마케팅 정보 수신(선택)'에 동의하면 뉴스 브리핑·새 코스 알림 두 가지를 켠다.
--   2) newsletter_subscribers: 로그인하지 않은 사람의 뉴스 브리핑 구독. 이메일만 받는다.
--      확인 메일 링크를 눌러야(confirmed) 보낸다. 7일 안에 확인하지 않으면 지운다.
--      서버(service_role)만 읽고 쓴다.
--   3) notification_deliveries 가 구독자 발송도 기록한다(user_id 또는 subscriber_id 중 하나).

-- 1) 수신 동의 기준 합치기 ------------------------------------------------------

-- 1-1) 기존 값 옮기기. 트리거가 동의 시각을 지금으로 덮지 않게 잠시 끄고, 원래 동의 시각을 남긴다.
alter table public.profiles disable trigger profiles_stamp_notify_agreed_at;

update public.profiles
   set notify_news = true,
       notify_news_agreed_at = case
         when notify_news then coalesce(notify_news_agreed_at, marketing_agreed_at, now())
         else coalesce(marketing_agreed_at, now())
       end,
       notify_content = true,
       notify_content_agreed_at = case
         when notify_content then coalesce(notify_content_agreed_at, marketing_agreed_at, now())
         else coalesce(marketing_agreed_at, now())
       end
 where marketing_opt_in
   and deleted_at is null;

alter table public.profiles enable trigger profiles_stamp_notify_agreed_at;

-- 1-2) 동의 시각 트리거: 가입(insert) 때도 시각을 찍는다. 수정(update) 동작은 0032와 같다.
create or replace function private.stamp_notify_agreed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.notify_news_agreed_at := case when new.notify_news then now() else null end;
    new.notify_content_agreed_at := case when new.notify_content then now() else null end;
    return new;
  end if;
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

create trigger profiles_stamp_notify_agreed_at_insert
  before insert on public.profiles
  for each row execute function private.stamp_notify_agreed_at();

-- 1-3) 동의 기록: 필수 3개는 0028과 같다. 마케팅 동의는 뉴스 브리핑·새 코스 알림을 켠다.
--      동의하지 않았으면 알림 설정을 건드리지 않는다(이미 켠 설정을 끄지 않는다).
create or replace function private.record_consent(
  p_over14 boolean,
  p_terms boolean,
  p_privacy boolean,
  p_marketing boolean
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  marketing boolean := coalesce(p_marketing, false);
  updated integer;
begin
  if uid is null then
    raise exception 'consent_required' using errcode = 'P0001';
  end if;
  if not (coalesce(p_over14, false) and coalesce(p_terms, false) and coalesce(p_privacy, false)) then
    raise exception 'consent_required' using errcode = 'P0001';
  end if;

  update public.profiles
     set over14_confirmed_at = coalesce(over14_confirmed_at, now()),
         terms_agreed_at = coalesce(terms_agreed_at, now()),
         privacy_agreed_at = coalesce(privacy_agreed_at, now()),
         notify_news = notify_news or marketing,
         notify_content = notify_content or marketing
   where id = uid and deleted_at is null;
  get diagnostics updated = row_count;
  if updated = 0 then
    raise exception 'profile_not_found' using errcode = 'P0002';
  end if;
end;
$$;

-- 1-4) 가입 트리거: 이메일 가입 폼의 마케팅 동의를 알림 설정으로 기록한다(동의 시각은 insert 트리거가 찍는다).
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  consented boolean := coalesce(
    (meta ->> 'over14') = 'true' and (meta ->> 'terms') = 'true' and (meta ->> 'privacy') = 'true', false);
  -- 키가 없으면 비교 결과가 null 이라 not null 열에 넣을 때 가입이 실패한다. 반드시 false 로 바꾼다.
  marketing boolean := coalesce((meta ->> 'marketing_opt_in') = 'true', false);
  consent_at timestamptz := case when consented then now() else null end;
begin
  begin
    insert into public.profiles (
      id, nickname, over14_confirmed_at, terms_agreed_at, privacy_agreed_at, notify_news, notify_content
    )
    values (
      new.id, private.pick_nickname(meta ->> 'nickname', new.id),
      consent_at, consent_at, consent_at, marketing, marketing
    )
    on conflict (id) do nothing;
  exception when unique_violation then
    -- 같은 순간에 같은 닉네임으로 가입한 경우: 가입을 막지 않고 겹치지 않는 임의 닉네임을 준다.
    insert into public.profiles (
      id, nickname, over14_confirmed_at, terms_agreed_at, privacy_agreed_at, notify_news, notify_content
    )
    values (
      new.id, private.unique_fallback_nickname('회원', new.id),
      consent_at, consent_at, consent_at, marketing, marketing
    )
    on conflict (id) do nothing;
  end;
  return new;
end;
$$;

-- 1-5) 옛 열 지우기. 이 열을 읽던 함수는 위에서 모두 바꿨다.
alter table public.profiles
  drop column marketing_opt_in,
  drop column marketing_agreed_at;

-- 2) 비회원 구독자 ---------------------------------------------------------------
create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null
    check (char_length(email) between 3 and 254 and email = lower(email) and position('@' in email) > 1),
  status text not null default 'pending' check (status in ('pending', 'confirmed')),
  -- 확인 링크 토큰의 SHA-256(hex). 원문은 저장하지 않는다. 확인하면 비운다.
  confirm_token_hash text check (confirm_token_hash is null or confirm_token_hash ~ '^[0-9a-f]{64}$'),
  confirm_sent_at timestamptz,
  -- 수신 동의 시각(정보통신망법 제50조 제8항의 2년마다 확인 기준).
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint newsletter_subscribers_email_key unique (email),
  constraint newsletter_subscribers_confirm_state check (
    (status = 'pending' and confirmed_at is null and confirm_token_hash is not null)
    or (status = 'confirmed' and confirmed_at is not null and confirm_token_hash is null)
  )
);

comment on table public.newsletter_subscribers is
  '비회원 뉴스 브리핑 구독자(이메일만). 확인 메일을 눌러야 confirmed. 미확인 7일 뒤 삭제, 수신 거부 시 즉시 삭제. service_role 전용.';

create unique index newsletter_subscribers_token_idx
  on public.newsletter_subscribers (confirm_token_hash)
  where confirm_token_hash is not null;
create index newsletter_subscribers_pending_idx
  on public.newsletter_subscribers (created_at)
  where status = 'pending';

alter table public.newsletter_subscribers enable row level security;
-- 정책을 만들지 않는다: anon·authenticated는 모든 행이 막히고, 권한도 거둔다.
revoke all on table public.newsletter_subscribers from public, anon, authenticated;
grant select, insert, update, delete on table public.newsletter_subscribers to service_role;

-- 3) 발송 기록이 구독자도 담는다 ---------------------------------------------------
alter table public.notification_deliveries
  alter column user_id drop not null,
  add column subscriber_id uuid references public.newsletter_subscribers (id) on delete cascade,
  add constraint notification_deliveries_one_owner check (num_nonnulls(user_id, subscriber_id) = 1),
  drop constraint notification_deliveries_kind_check,
  add constraint notification_deliveries_kind_check
    check (kind in ('comment', 'news', 'content', 'newsletter', 'newsletter_confirm'));

create index notification_deliveries_subscriber_idx
  on public.notification_deliveries (subscriber_id, kind, created_at desc)
  where subscriber_id is not null;

-- 4) 마지막 확인 메일 뒤 7일 넘게 확인하지 않은 구독 신청 지우기(링크 기한과 맞춤) ------------------------------------------
create function private.purge_unconfirmed_subscribers()
returns integer
language sql
volatile
security definer
set search_path = ''
as $$
  with gone as (
    delete from public.newsletter_subscribers
     where status = 'pending'
       and coalesce(confirm_sent_at, created_at) < now() - interval '7 days'
    returning 1
  )
  select count(*)::integer from gone;
$$;
revoke all on function private.purge_unconfirmed_subscribers() from public, anon, authenticated;

-- 한국 시간 새벽 4시 20분(19:20 UTC). 0032 정리(19:10)와 겹치지 않게 10분 뒤.
select cron.schedule(
  'promptfit-newsletter-pending-purge',
  '20 19 * * *',
  'select private.purge_unconfirmed_subscribers()'
);

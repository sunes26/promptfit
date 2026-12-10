-- 0036: 광고성 정보 수신 동의 이력, 처리 결과 통지, 2년마다 동의 재확인에 필요한 것.
--   정보통신망법 시행령 제62조의2: 동의·거부·철회 의사를 표시한 날부터 14일 안에
--     전송자 명칭, 그 사실과 날짜, 처리 결과를 알린다 → 이력(marketing_consent_events)에 적고, 서버가 메일로 알린다.
--   정보통신망법 시행령 제62조의3: 동의일부터 2년마다 동의 여부를 확인한다 → 동의 시각은 0032/0035가 이미 갖고 있다.
--
--   1) marketing_consent_events: 동의·철회 이력. 이메일은 SHA-256 해시(소문자 기준)만 둔다.
--      서버(service_role)만 읽고 쓴다. 3년 보관(2년 확인 주기 + 분쟁 대비 1년) 뒤 매일 지운다.
--      예외: 비회원에게 처리 결과를 알릴 이메일(notice_email)은 안내를 보내면 바로 비우고,
--      보내지 못하면 14일(통지 기한) 뒤 비운다. 수신 거부로 구독 행이 지워져도 크론이 이 주소로 다시 시도할 수 있다.
--   2) profiles 트리거: 회원이 뉴스 브리핑·새 코스 알림을 켜거나 끄면 이력에 한 줄 남긴다.
--      통지 메일은 서버가 하루 한 번 묶어서 보낸다(notice_sent_at이 비어 있으면 아직 안 보낸 것).
--   3) 발송 기록 종류에 통지(consent_notice)·재확인(consent_reconfirm)을 더한다.

-- 1) 동의 이력 -------------------------------------------------------------------
create table public.marketing_consent_events (
  id bigint generated always as identity primary key,
  audience text not null check (audience in ('member', 'subscriber')),
  -- 계정·구독 행이 지워져도 이력은 남아야 해서 외래키를 걸지 않는다.
  user_id uuid,
  subscriber_id uuid,
  -- 이메일 원문은 두지 않는다: 소문자로 맞춘 주소의 SHA-256(hex).
  email_hash text not null check (email_hash ~ '^[0-9a-f]{64}$'),
  channel text not null check (channel in ('news', 'content', 'newsletter')),
  action text not null check (action in ('opt_in', 'opt_out')),
  source text not null check (source in ('signup', 'settings', 'confirm', 'unsubscribe', 'withdraw')),
  occurred_at timestamptz not null default now(),
  -- 처리 결과를 알린 시각. 비어 있고 통지가 필요한 이력이 '보낼 차례'다.
  notice_sent_at timestamptz,
  -- 비회원에게 알릴 주소. 통지를 마치면 비운다(회원은 계정에서 찾으므로 쓰지 않는다).
  notice_email text check (notice_email is null or char_length(notice_email) <= 254),
  constraint marketing_consent_events_notice_email check (
    notice_email is null or (audience = 'subscriber' and notice_sent_at is null)
  ),
  constraint marketing_consent_events_member_owner check ((audience = 'member') = (user_id is not null)),
  constraint marketing_consent_events_subscriber_owner check ((audience = 'subscriber') = (subscriber_id is not null))
);

comment on table public.marketing_consent_events is
  '광고성 정보 수신 동의·철회 이력(이메일은 SHA-256 해시만). 통지 메일 발송 여부 포함. service_role 전용, 3년 보관.';

create index marketing_consent_events_pending_idx
  on public.marketing_consent_events (notice_sent_at)
  where notice_sent_at is null and source <> 'withdraw';
create index marketing_consent_events_occurred_at_idx
  on public.marketing_consent_events (occurred_at);

alter table public.marketing_consent_events enable row level security;
-- 정책을 만들지 않는다: anon·authenticated는 모든 행이 막히고, 권한도 거둔다.
revoke all on table public.marketing_consent_events from public, anon, authenticated;
grant select, insert, update, delete on table public.marketing_consent_events to service_role;

-- 2) 회원 동의 변경 → 이력 ---------------------------------------------------------
-- 가입(insert)이면 켜진 항목마다 opt_in, 수정(update)이면 값이 바뀐 항목마다 opt_in/opt_out.
-- source: 탈퇴 처리(deleted_at이 찍힘)면 withdraw, 가입 동의를 처음 기록하는 수정이면 signup, 그 밖엔 settings.
-- 탈퇴로 인한 철회는 계정이 사라져 알릴 곳이 없으니 처음부터 통지를 마친 것으로 둔다.
-- 이메일은 auth.users에서 읽는다. 탈퇴 처리(handle_user_deleted)는 auth 행이 이미 지워진 뒤에 돌아서
-- 보통 주소를 찾을 수 없다: 그때는 해시를 만들 수 없으니 이력을 남기지 않는다(주소가 아직 있으면 withdraw로 남긴다).
-- (해시는 pgcrypto 대신 기본 내장 sha256()을 쓴다: 확장 설치 여부에 기대지 않는다.)
create function private.log_member_consent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  member_email text;
  hashed text;
  ch text;
  turned_on boolean;
  was_on boolean;
  src text;
begin
  select u.email into member_email from auth.users u where u.id = new.id;
  if member_email is null or member_email = '' then
    return new;
  end if;
  hashed := encode(sha256(convert_to(lower(member_email), 'UTF8')), 'hex');

  if tg_op = 'INSERT' then
    src := 'signup';
  elsif new.deleted_at is not null then
    src := 'withdraw';
  elsif old.terms_agreed_at is null and new.terms_agreed_at is not null then
    src := 'signup';
  else
    src := 'settings';
  end if;

  foreach ch in array array['news', 'content'] loop
    turned_on := case ch when 'news' then new.notify_news else new.notify_content end;
    if tg_op = 'INSERT' then
      if not turned_on then
        continue;
      end if;
    else
      was_on := case ch when 'news' then old.notify_news else old.notify_content end;
      if was_on is not distinct from turned_on then
        continue;
      end if;
    end if;

    insert into public.marketing_consent_events (
      audience, user_id, email_hash, channel, action, source, occurred_at, notice_sent_at
    )
    values (
      'member', new.id, hashed, ch,
      case when turned_on then 'opt_in' else 'opt_out' end,
      src, now(),
      case when src = 'withdraw' then now() else null end
    );
  end loop;
  return new;
end;
$$;
revoke all on function private.log_member_consent() from public, anon, authenticated;

create trigger profiles_log_member_consent
  after insert or update of notify_news, notify_content on public.profiles
  for each row execute function private.log_member_consent();

-- 3) 발송 기록 종류 ----------------------------------------------------------------
-- 수신 거부로 구독 행이 지워진 비회원에게 통지를 다시 보낼 때는 주인(회원·구독자)이 없는 기록이 생긴다.
-- 그래서 0035의 '주인은 정확히 하나' 제약을 통지(consent_notice)에 한해 '없어도 됨'으로 푼다.
alter table public.notification_deliveries
  drop constraint notification_deliveries_one_owner,
  add constraint notification_deliveries_one_owner check (
    num_nonnulls(user_id, subscriber_id) = 1
    or (kind = 'consent_notice' and num_nonnulls(user_id, subscriber_id) = 0)
  ),
  drop constraint notification_deliveries_kind_check,
  add constraint notification_deliveries_kind_check
    check (kind in (
      'comment', 'news', 'content', 'newsletter', 'newsletter_confirm',
      'consent_notice', 'consent_reconfirm'
    ));

-- 4) 3년 지난 이력 정리 + 14일 지난 안내용 이메일 비우기 ----------------------------------
create function private.purge_consent_events()
returns integer
language sql
volatile
security definer
set search_path = ''
as $$
  with cleared as (
    update public.marketing_consent_events
       set notice_email = null
     where notice_email is not null
       and occurred_at < now() - interval '14 days'
       and occurred_at >= now() - interval '3 years'
    returning 1
  ),
  gone as (
    delete from public.marketing_consent_events
     where occurred_at < now() - interval '3 years'
    returning 1
  )
  select count(*)::integer from gone;
$$;
revoke all on function private.purge_consent_events() from public, anon, authenticated;

-- 한국 시간 새벽 4시 30분(19:30 UTC). 0035 정리(19:20)와 겹치지 않게 10분 뒤.
select cron.schedule(
  'promptfit-consent-events-purge',
  '30 19 * * *',
  'select private.purge_consent_events()'
);

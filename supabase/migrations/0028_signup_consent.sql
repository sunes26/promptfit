-- 0028: 가입 동의(만 14세·이용약관·개인정보)를 DB에 기록하고, 동의 전에는 글·댓글을 쓰지 못하게 한다.
--   - 이메일 가입은 폼에서 동의를 받아 user metadata 로 보내고, handle_new_user 가 기록한다.
--   - 카카오·구글 가입은 동의 화면(/signup/consent)이나 /signup 에서 받은 동의로 record_consent 를 부른다.
-- 동의 열은 본인·타인 모두 API로 읽을 수 없다(열 권한을 주지 않는다). 읽기는 아래 함수로만 한다.

-- 1) 열 추가 ------------------------------------------------------------------
alter table public.profiles
  add column over14_confirmed_at timestamptz,
  add column terms_agreed_at timestamptz,
  add column privacy_agreed_at timestamptz,
  add column marketing_opt_in boolean not null default false,
  add column marketing_agreed_at timestamptz;

-- 2) 동의 기록(본인) -----------------------------------------------------------
-- 필수 3개가 모두 true 여야 한다. 처음 동의한 시각은 유지하고, 마케팅 수신은 그때그때 값으로 바꾼다.
create function private.record_consent(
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
         marketing_opt_in = coalesce(p_marketing, false),
         marketing_agreed_at = case
           when coalesce(p_marketing, false) then coalesce(marketing_agreed_at, now())
           else null
         end
   where id = uid and deleted_at is null;
  get diagnostics updated = row_count;
  if updated = 0 then
    raise exception 'profile_not_found' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function private.record_consent(boolean, boolean, boolean, boolean) from public, anon;
grant execute on function private.record_consent(boolean, boolean, boolean, boolean) to authenticated;

-- API(PostgREST)로 노출되는 얇은 래퍼(0010·0027과 같은 방식).
create function public.record_consent(
  p_over14 boolean,
  p_terms boolean,
  p_privacy boolean,
  p_marketing boolean
)
returns void
language sql
volatile
security invoker
set search_path = ''
as $$
  select private.record_consent(p_over14, p_terms, p_privacy, p_marketing);
$$;
revoke all on function public.record_consent(boolean, boolean, boolean, boolean) from public, anon;
grant execute on function public.record_consent(boolean, boolean, boolean, boolean) to authenticated;

-- 3) 동의 여부 -----------------------------------------------------------------
create function private.has_consented(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.terms_agreed_at is not null
            and p.privacy_agreed_at is not null
            and p.over14_confirmed_at is not null
       from public.profiles p
      where p.id = p_user_id),
    false);
$$;
revoke all on function private.has_consented(uuid) from public, anon, authenticated;

create function private.my_consent_status()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_consented((select auth.uid()));
$$;
revoke all on function private.my_consent_status() from public, anon;
grant execute on function private.my_consent_status() to authenticated;

create function public.my_consent_status()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select private.my_consent_status();
$$;
revoke all on function public.my_consent_status() from public, anon;
grant execute on function public.my_consent_status() to authenticated;

-- 4) 가입 트리거: 이메일 가입 폼이 보낸 동의를 기록한다(0027의 닉네임 처리는 그대로) ----------
-- 카카오·구글 가입에는 이 값이 없어 null 로 남고, 동의 화면을 거쳐야 채워진다.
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
      id, nickname, over14_confirmed_at, terms_agreed_at, privacy_agreed_at, marketing_opt_in, marketing_agreed_at
    )
    values (
      new.id, private.pick_nickname(meta ->> 'nickname', new.id),
      consent_at, consent_at, consent_at, marketing, case when marketing then now() else null end
    )
    on conflict (id) do nothing;
  exception when unique_violation then
    -- 같은 순간에 같은 닉네임으로 가입한 경우: 가입을 막지 않고 겹치지 않는 임의 닉네임을 준다.
    insert into public.profiles (
      id, nickname, over14_confirmed_at, terms_agreed_at, privacy_agreed_at, marketing_opt_in, marketing_agreed_at
    )
    values (
      new.id, private.unique_fallback_nickname('회원', new.id),
      consent_at, consent_at, consent_at, marketing, case when marketing then now() else null end
    )
    on conflict (id) do nothing;
  end;
  return new;
end;
$$;

-- 5) 쓰기 가드: 동의하지 않은 계정은 새 글·댓글을 쓸 수 없다(운영진·보관기간 정리 제외) --------
create function private.guard_consent_required()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.in_retention_purge() then
    return new;
  end if;
  if not private.has_consented(new.author_id) and not private.is_staff_id(new.author_id) then
    raise exception 'consent_required' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_consent_required() from public, anon, authenticated;

create trigger board_posts_guard_consent
  before insert on public.board_posts
  for each row execute function private.guard_consent_required();
create trigger board_comments_guard_consent
  before insert on public.board_comments
  for each row execute function private.guard_consent_required();

-- 6) 기존 회원 채우기 ------------------------------------------------------------
-- 이메일로 가입한 회원은 가입 폼에서 필수 3개에 체크해야만 가입할 수 있었다(폼이 막았다).
-- 그래서 가입 시각(auth.users.created_at)을 동의 시각으로 옮긴다. 마케팅 수신 선택도 metadata 에서 옮긴다.
-- 카카오·구글로만 가입한 회원은 동의 기록이 없으므로 null 로 두고, 다음 로그인 때 동의 화면으로 보낸다.
update public.profiles p
   set over14_confirmed_at = u.created_at,
       terms_agreed_at = u.created_at,
       privacy_agreed_at = u.created_at,
       marketing_opt_in = coalesce((u.raw_user_meta_data ->> 'marketing_opt_in') = 'true', false),
       marketing_agreed_at = case
         when (u.raw_user_meta_data ->> 'marketing_opt_in') = 'true' then u.created_at
         else null
       end
  from auth.users u
 where u.id = p.id
   and p.terms_agreed_at is null
   and p.privacy_agreed_at is null
   and p.over14_confirmed_at is null
   and (u.raw_app_meta_data ->> 'provider') = 'email'
   and (u.raw_user_meta_data ? 'nickname');

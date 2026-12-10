-- 0030: 요청 횟수 제한(rate limit)을 서버리스 인스턴스끼리 공유하는 저장소.
--   - 지금까지는 인스턴스 메모리에서 셌다(src/lib/rate-limit.ts). 인스턴스가 늘면 한도도 늘어나는 문제가 있었다.
--   - 고정 창(fixed window) 카운터: 키마다 한 행. 창이 끝났으면 1부터 다시 센다. 증가는 upsert 한 문장이라 원자적이다.
--   - 표는 private 스키마에 두고 RLS를 켠다(정책 없음). anon·authenticated는 표도 함수도 직접 못 쓴다.
--   - 함수 public.rate_limit_hit는 서버의 service_role만 부른다(라우트가 관리자 클라이언트로 RPC 호출).
--   - 키는 앱이 이미 해시한 값(IP·이메일 SHA-256) 또는 회원 id를 쓴다. 원문 IP·이메일은 저장하지 않는다.
--   - 만료된 행은 함수가 가끔(약 1%) 지운다. 별도 예약 작업 없이 표가 무한히 커지지 않게 한다.

create table private.rate_limits (
  key text primary key check (char_length(key) between 1 and 200),
  window_start timestamptz not null default now(),
  hits integer not null default 1 check (hits >= 1),
  expires_at timestamptz not null
);

comment on table private.rate_limits is
  '요청 횟수 제한 카운터(고정 창). public.rate_limit_hit로만 쓴다. 키는 해시 또는 회원 id.';

create index rate_limits_expires_at_idx on private.rate_limits (expires_at);

alter table private.rate_limits enable row level security;
revoke all on table private.rate_limits from public, anon, authenticated;

create or replace function public.rate_limit_hit(p_key text, p_limit integer, p_window_seconds integer)
returns table (ok boolean, retry_after integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_hits integer;
  v_expires timestamptz;
begin
  if p_key is null or char_length(p_key) not between 1 and 200 then
    raise exception 'rate_limit_bad_key' using errcode = '22023';
  end if;
  if p_limit is null or p_limit < 1 or p_window_seconds is null or p_window_seconds not between 1 and 604800 then
    raise exception 'rate_limit_bad_args' using errcode = '22023';
  end if;

  insert into private.rate_limits as r (key, window_start, hits, expires_at)
  values (p_key, v_now, 1, v_now + make_interval(secs => p_window_seconds))
  on conflict (key) do update
    set window_start = case when r.expires_at <= v_now then v_now else r.window_start end,
        hits = case when r.expires_at <= v_now then 1 else r.hits + 1 end,
        expires_at = case when r.expires_at <= v_now
                          then v_now + make_interval(secs => p_window_seconds)
                          else r.expires_at end
  returning r.hits, r.expires_at into v_hits, v_expires;

  -- 가끔 만료 행 정리(요청마다 하지 않는다). 방금 쓴 행은 만료 전이라 지워지지 않는다.
  if random() < 0.01 then
    delete from private.rate_limits where expires_at < v_now - interval '1 hour';
  end if;

  ok := v_hits <= p_limit;
  retry_after := case when ok then 0
                      else greatest(1, ceil(extract(epoch from (v_expires - v_now)))::integer) end;
  return next;
end;
$$;

comment on function public.rate_limit_hit(text, integer, integer) is
  '키의 요청 1회를 세고 한도 안이면 ok=true. 막히면 retry_after(초). service_role 전용.';

revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;

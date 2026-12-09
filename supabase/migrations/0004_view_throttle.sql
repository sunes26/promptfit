-- 0004_view_throttle: 조회수 RPC에 글별 분당 호출 상한을 둔다.
-- 서버 액션은 service_role 없이 publishable 키(anon/authenticated)로 함수를 부르므로
-- EXECUTE를 걷으면 앱도 못 부른다. 대신 함수 안에서 빈도를 제한해 반복 호출로 부풀리는 것을 막는다.

create table private.post_view_buckets (
  post_id bigint not null,
  bucket timestamptz not null,
  hits integer not null default 0,
  primary key (post_id, bucket)
);
revoke all on table private.post_view_buckets from public, anon, authenticated;

create or replace function public.increment_post_views(p_post_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hits integer;
begin
  -- 없는 글·숨김 글은 버킷도 만들지 않는다(임의 id로 테이블이 불어나는 것 방지).
  if not exists (select 1 from public.board_posts where id = p_post_id and status = 'visible') then
    return;
  end if;

  insert into private.post_view_buckets as b (post_id, bucket, hits)
  values (p_post_id, date_trunc('minute', now()), 1)
  on conflict (post_id, bucket) do update set hits = b.hits + 1
  returning hits into v_hits;

  -- 한 글에 분당 20회까지만 센다. 사람이 정상적으로 읽는 속도보다 훨씬 넉넉하다.
  if v_hits > 20 then
    return;
  end if;

  -- 오래된 버킷은 가끔 지운다.
  if random() < 0.02 then
    delete from private.post_view_buckets where bucket < now() - interval '1 hour';
  end if;

  update public.board_posts set views = views + 1 where id = p_post_id and status = 'visible';
end;
$$;

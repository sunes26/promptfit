-- 0018: 수신함 집계. 상태별 건수, 강의 요청의 도구별 건수(최근 30일), 오류 제보 페이지별 묶음.
-- 읽기 전용 함수라 감사 로그는 남기지 않는다. 모두 운영진만 부를 수 있다.

-- 상태별 건수(칩 옆 숫자) + 종류별 추가 집계.
create function public.admin_inbox_summary(p_kind text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  counts jsonb;
  extra jsonb := '{}'::jsonb;
  month_start timestamptz := date_trunc('month', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
begin
  perform private.require_staff();
  if p_kind not in ('error_report', 'course_request', 'contact') then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  if p_kind = 'error_report' then
    select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) into counts
      from (select status, count(*) as n from public.error_reports group by status) t;
  elsif p_kind = 'course_request' then
    select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) into counts
      from (select status, count(*) as n from public.course_requests group by status) t;
    extra := jsonb_build_object(
      'tools', (
        select coalesce(jsonb_agg(jsonb_build_object('tool', tool, 'n', n) order by n desc, tool), '[]'::jsonb)
          from (
            select tool, count(*) as n
              from public.course_requests r, unnest(r.tools) as tool
             where r.created_at >= now() - interval '30 days'
             group by tool
             order by n desc, tool
             limit 8
          ) x
      ),
      'done_this_month', (
        select count(*) from public.course_requests
         where status = 'done' and handled_at >= month_start
      )
    );
  else
    select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) into counts
      from (select status, count(*) as n from public.contact_messages group by status) t;
  end if;

  return jsonb_build_object('counts', counts) || extra;
end;
$$;
revoke all on function public.admin_inbox_summary(text) from public, anon;
grant execute on function public.admin_inbox_summary(text) to authenticated;

-- 오류 제보를 페이지(path)별로 묶어 보기. p_status가 null이면 전체.
create function public.admin_error_report_groups(p_status text, p_query text, p_limit integer, p_offset integer)
returns table (
  path text,
  report_count integer,
  open_count integer,
  top_category text,
  last_verified date,
  latest_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_q text := nullif(btrim(replace(replace(replace(coalesce(p_query, ''), chr(92), ''), '%', ''), '_', '')), '');
begin
  perform private.require_staff();
  if p_status is not null and p_status not in ('new', 'triaged', 'fixed', 'wontfix', 'duplicate') then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  if v_q is not null then
    v_q := left(v_q, 100);
  end if;
  return query
  with grouped as (
    select e.path as g_path,
           count(*)::integer as n,
           (count(*) filter (where e.status in ('new', 'triaged')))::integer as open_n,
           mode() within group (order by e.category) as top_cat,
           max(e.last_verified) as verified,
           max(e.created_at) as latest
      from public.error_reports e
     where (p_status is null or e.status = p_status)
       and (v_q is null or e.path ilike '%' || v_q || '%' or e.text ilike '%' || v_q || '%')
     group by e.path
  )
  select g.g_path, g.n, g.open_n, g.top_cat, g.verified, g.latest, (count(*) over ())::bigint
    from grouped g
   order by g.n desc, g.latest desc
   limit greatest(least(p_limit, 100), 1)
  offset greatest(p_offset, 0);
end;
$$;
revoke all on function public.admin_error_report_groups(text, text, integer, integer) from public, anon;
grant execute on function public.admin_error_report_groups(text, text, integer, integer) to authenticated;

-- 0017: 신고 처리함 탭·검색, 대시보드 통계·최근 처리 기록.
-- 모든 함수는 운영자(require_staff)만 부르고, 신고자 신원은 어디에도 내보내지 않는다.

-- ===== 신고 목록: 탭(open/auto/resolved/dismissed) + 검색 =====
-- 인자가 늘어난 새 함수로 만든다. 옛 3인자 함수는 배포 순서(DB 먼저, 코드 나중)를 위해 남겨 두고 뒤 마이그레이션에서 지운다.

create function public.admin_list_report_targets(p_view text, p_query text, p_limit integer, p_offset integer)
returns table (
  target_type text,
  target_id bigint,
  report_count integer,
  privacy_count integer,
  top_reason text,
  first_reported_at timestamptz,
  last_reported_at timestamptz,
  has_open boolean,
  target_status text,
  target_title text,
  target_excerpt text,
  post_id bigint,
  author_nickname text,
  auto_hidden boolean,
  author_deleted boolean,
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
  if p_view not in ('open', 'auto', 'resolved', 'dismissed') then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  if v_q is not null and char_length(v_q) > 100 then
    v_q := left(v_q, 100);
  end if;
  return query
  with grouped as (
    select r.target_type as tt, r.target_id as tid,
           count(*)::integer as n,
           (count(*) filter (where r.reason = 'privacy'))::integer as privacy_n,
           mode() within group (order by r.reason) as top_reason,
           min(r.created_at) as first_at,
           max(r.created_at) as last_at,
           bool_or(r.status = 'open') as has_open,
           bool_and(r.status = 'dismissed') as all_dismissed
      from public.board_reports r
     group by r.target_type, r.target_id
  ),
  joined as (
    select g.*,
           coalesce(p.status, c.status) as t_status,
           case when g.tt = 'post' then p.title else null end as t_title,
           left(coalesce(p.body, c.body, ''), 120) as t_excerpt,
           case when g.tt = 'post' then p.id else c.post_id end as t_post_id,
           (select pr.nickname::text from public.profiles pr where pr.id = coalesce(p.author_id, c.author_id)) as t_author,
           exists (
             select 1 from public.admin_audit_logs a
              where a.actor_id is null and a.target_type = g.tt and a.target_id = g.tid::text
                and a.action in ('post.auto_hide', 'comment.auto_hide')
           ) as t_auto
      from grouped g
      left join public.board_posts p on g.tt = 'post' and p.id = g.tid
      left join public.board_comments c on g.tt = 'comment' and c.id = g.tid
  ),
  filtered as (
    select j.*, (count(*) over ())::bigint as total
      from joined j
     where (case p_view
              when 'open' then j.has_open
              when 'auto' then j.has_open and j.t_auto
              when 'resolved' then (not j.has_open and not j.all_dismissed)
              else (not j.has_open and j.all_dismissed)
            end)
       and (v_q is null
            or coalesce(j.t_title, '') ilike '%' || v_q || '%'
            or j.t_excerpt ilike '%' || v_q || '%'
            or coalesce(j.t_author, '') ilike '%' || v_q || '%')
  )
  select f.tt, f.tid, f.n, f.privacy_n, f.top_reason, f.first_at, f.last_at, f.has_open,
         f.t_status, f.t_title, f.t_excerpt, f.t_post_id, f.t_author, f.t_auto,
         private.is_author_deleted(f.tt, f.tid),
         f.total
    from filtered f
   order by (f.privacy_n > 0) desc, f.n desc, f.first_at asc
   limit greatest(least(p_limit, 100), 1)
  offset greatest(p_offset, 0);
end;
$$;

revoke all on function public.admin_list_report_targets(text, text, integer, integer) from public, anon;
grant execute on function public.admin_list_report_targets(text, text, integer, integer) to authenticated;

-- ===== 탭 건수 =====
create function public.admin_report_tab_counts()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_staff();
  return (
    with grouped as (
      select r.target_type as tt, r.target_id as tid,
             bool_or(r.status = 'open') as has_open,
             bool_and(r.status = 'dismissed') as all_dismissed
        from public.board_reports r
       group by r.target_type, r.target_id
    ),
    flagged as (
      select g.*,
             exists (
               select 1 from public.admin_audit_logs a
                where a.actor_id is null and a.target_type = g.tt and a.target_id = g.tid::text
                  and a.action in ('post.auto_hide', 'comment.auto_hide')
             ) as t_auto
        from grouped g
    )
    select jsonb_build_object(
      'open', count(*) filter (where has_open),
      'auto', count(*) filter (where has_open and t_auto),
      'resolved', count(*) filter (where not has_open and not all_dismissed),
      'dismissed', count(*) filter (where not has_open and all_dismissed)
    )
    from flagged
  );
end;
$$;
revoke all on function public.admin_report_tab_counts() from public, anon;
grant execute on function public.admin_report_tab_counts() to authenticated;

-- ===== 대시보드 통계 (날짜 경계는 한국 시간 기준) =====
create function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  today_start timestamptz := date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
  yesterday_start timestamptz := today_start - interval '1 day';
begin
  perform private.require_staff();
  return jsonb_build_object(
    'reports_today', (select count(*) from (
                        select 1 from public.board_reports where created_at >= today_start
                         group by target_type, target_id) t),
    'contact_overdue', (select count(*) from public.contact_messages
                         where status = 'new' and created_at < now() - interval '24 hours'),
    'errors_today', (select count(*) from public.error_reports where created_at >= today_start),
    'signups_today', (select count(*) from public.profiles where created_at >= today_start),
    'signups_yesterday', (select count(*) from public.profiles
                           where created_at >= yesterday_start and created_at < today_start),
    'posts_today', (select count(*) from public.board_posts where created_at >= today_start),
    'comments_today', (select count(*) from public.board_comments where created_at >= today_start),
    'reported_comments_open', (select count(*) from (
                                 select 1 from public.board_reports
                                  where target_type = 'comment' and status = 'open'
                                  group by target_id) t),
    'active_bans', (select count(*) from public.profiles where write_banned_until > now()),
    'bans_ending_7d', (select count(*) from public.profiles
                        where write_banned_until > now() and write_banned_until <= now() + interval '7 days')
  );
end;
$$;
revoke all on function public.admin_dashboard_stats() from public, anon;
grant execute on function public.admin_dashboard_stats() to authenticated;

-- ===== 최근 처리 기록 (감사 로그 일부) =====
-- audit 테이블은 관리자만 직접 읽을 수 있어서, 운영진이 대시보드에서 볼 수 있는 최소 열만 함수로 연다.
create function public.admin_recent_actions(p_limit integer)
returns table (
  created_at timestamptz,
  action text,
  target_type text,
  target_id text,
  note text,
  automatic boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_staff();
  return query
  select a.created_at, a.action, a.target_type, a.target_id, a.note, (a.actor_id is null)
    from public.admin_audit_logs a
   order by a.created_at desc, a.id desc
   limit greatest(least(p_limit, 20), 1);
end;
$$;
revoke all on function public.admin_recent_actions(integer) from public, anon;
grant execute on function public.admin_recent_actions(integer) to authenticated;

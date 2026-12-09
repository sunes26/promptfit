-- 0014_admin_moderation: 운영자 RPC(신고·글·댓글·수신함) + 신고 3명 자동 숨김
-- 설계: docs/research/admin-design.md 6.3, 7.2~7.4. 추가만 하는 변경이다.
--
-- 모든 admin_* 함수: security definer, search_path 비움, 첫 줄에서 운영자 확인(private.require_staff),
-- 변경과 감사 로그는 같은 트랜잭션, anon 실행 권한 회수.

-- 운영자(이메일 인증 완료)가 아니면 거부한다. 42501 = insufficient_privilege.
create function private.require_staff()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not ((select private.is_staff()) and (select private.is_email_confirmed())) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end;
$$;
revoke all on function private.require_staff() from public, anon;
grant execute on function private.require_staff() to authenticated;

-- 처분 사유: 앞뒤 공백을 걷고 2~500자.
create function private.clean_reason(p_reason text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  r text := btrim(coalesce(p_reason, ''));
begin
  if char_length(r) < 2 or char_length(r) > 500 then
    raise exception 'invalid_reason' using errcode = '22023';
  end if;
  return r;
end;
$$;
revoke all on function private.clean_reason(text) from public, anon, authenticated;

-- ── 글·댓글 상태 ───────────────────────────────────────────────────────

create function public.admin_set_post_status(p_post_id bigint, p_status text, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  reason text;
  prev text;
begin
  perform private.require_staff();
  reason := private.clean_reason(p_reason);
  if p_status not in ('visible', 'hidden', 'deleted') then
    raise exception 'invalid_status' using errcode = '22023';
  end if;
  select status into prev from public.board_posts where id = p_post_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  update public.board_posts set status = p_status where id = p_post_id;
  -- 숨기거나 지우면 이 글의 열린 신고는 처리된 것으로 닫는다.
  if p_status <> 'visible' then
    update public.board_reports set status = 'resolved'
     where target_type = 'post' and target_id = p_post_id and status = 'open';
  end if;
  perform private.write_audit(
    'post.set_status', 'post', p_post_id::text,
    jsonb_build_object('status', prev), jsonb_build_object('status', p_status), reason
  );
end;
$$;

create function public.admin_set_comment_status(p_comment_id bigint, p_status text, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  reason text;
  prev text;
begin
  perform private.require_staff();
  reason := private.clean_reason(p_reason);
  if p_status not in ('visible', 'hidden', 'deleted') then
    raise exception 'invalid_status' using errcode = '22023';
  end if;
  select status into prev from public.board_comments where id = p_comment_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  update public.board_comments set status = p_status where id = p_comment_id;
  if p_status <> 'visible' then
    update public.board_reports set status = 'resolved'
     where target_type = 'comment' and target_id = p_comment_id and status = 'open';
  end if;
  perform private.write_audit(
    'comment.set_status', 'comment', p_comment_id::text,
    jsonb_build_object('status', prev), jsonb_build_object('status', p_status), reason
  );
end;
$$;

create function public.admin_set_post_pinned(p_post_id bigint, p_pinned boolean, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  reason text;
  prev boolean;
begin
  perform private.require_staff();
  reason := private.clean_reason(p_reason);
  select pinned into prev from public.board_posts where id = p_post_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  update public.board_posts set pinned = p_pinned where id = p_post_id;
  perform private.write_audit(
    'post.set_pinned', 'post', p_post_id::text,
    jsonb_build_object('pinned', prev), jsonb_build_object('pinned', p_pinned), reason
  );
end;
$$;

-- ── 신고 처리 ──────────────────────────────────────────────────────────

-- 같은 대상의 열린 신고를 한꺼번에 닫는다. resolution: resolved(조치함) | dismissed(기각)
create function public.admin_resolve_report(
  p_target_type text,
  p_target_id bigint,
  p_resolution text,
  p_note text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  reason text;
  closed integer;
begin
  perform private.require_staff();
  reason := private.clean_reason(p_note);
  if p_target_type not in ('post', 'comment') or p_resolution not in ('resolved', 'dismissed') then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  update public.board_reports set status = p_resolution
   where target_type = p_target_type and target_id = p_target_id and status = 'open';
  get diagnostics closed = row_count;
  if closed = 0 then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  perform private.write_audit(
    'report.' || p_resolution, p_target_type, p_target_id::text,
    jsonb_build_object('status', 'open'), jsonb_build_object('status', p_resolution, 'closed', closed), reason
  );
  return closed;
end;
$$;

-- 신고 목록: 신고 1건이 아니라 대상(글/댓글) 1개가 한 줄. 신고자 정보는 돌려주지 않는다(보복 방지).
-- p_view: open(열린 신고가 있는 대상) | closed(모두 처리된 대상)
create function public.admin_list_report_targets(p_view text, p_limit integer, p_offset integer)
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
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_staff();
  if p_view not in ('open', 'closed') then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  return query
  with grouped as (
    select r.target_type as tt, r.target_id as tid,
           count(*)::integer as n,
           (count(*) filter (where r.reason = 'privacy'))::integer as privacy_n,
           mode() within group (order by r.reason) as top_reason,
           min(r.created_at) as first_at,
           max(r.created_at) as last_at,
           bool_or(r.status = 'open') as has_open
      from public.board_reports r
     group by r.target_type, r.target_id
  ),
  filtered as (
    select g.*, (count(*) over ())::bigint as total
      from grouped g
     where (p_view = 'open' and g.has_open) or (p_view = 'closed' and not g.has_open)
  )
  select f.tt, f.tid, f.n, f.privacy_n, f.top_reason, f.first_at, f.last_at, f.has_open,
         coalesce(p.status, c.status),
         case when f.tt = 'post' then p.title else null end,
         left(coalesce(p.body, c.body, ''), 120),
         case when f.tt = 'post' then p.id else c.post_id end,
         (select pr.nickname::text from public.profiles pr where pr.id = coalesce(p.author_id, c.author_id)),
         exists (
           select 1 from public.admin_audit_logs a
            where a.actor_id is null and a.target_type = f.tt and a.target_id = f.tid::text
              and a.action in ('post.auto_hide', 'comment.auto_hide')
         ),
         f.total
    from filtered f
    left join public.board_posts p on f.tt = 'post' and p.id = f.tid
    left join public.board_comments c on f.tt = 'comment' and c.id = f.tid
   order by (f.privacy_n > 0) desc, f.n desc, f.first_at asc
   limit greatest(least(p_limit, 100), 1)
  offset greatest(p_offset, 0);
end;
$$;

-- 신고 상세: 대상 원문 + 작성자 요약 + 신고 사유 목록(신고자 제외).
create function public.admin_report_detail(p_target_type text, p_target_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  perform private.require_staff();
  if p_target_type = 'post' then
    select jsonb_build_object(
             'target', jsonb_build_object(
               'type', 'post', 'id', p.id, 'post_id', p.id, 'status', p.status, 'category', p.category,
               'title', p.title, 'body', p.body, 'prompt_block', p.prompt_block, 'created_at', p.created_at),
             'author', jsonb_build_object(
               'id', a.id, 'nickname', a.nickname::text, 'role', a.role, 'joined_at', a.created_at,
               'post_count', (select count(*) from public.board_posts x where x.author_id = a.id),
               'comment_count', (select count(*) from public.board_comments x where x.author_id = a.id),
               'sanction_count', (select count(*) from public.user_sanctions s where s.user_id = a.id))
           )
      into result
      from public.board_posts p join public.profiles a on a.id = p.author_id
     where p.id = p_target_id;
  elsif p_target_type = 'comment' then
    select jsonb_build_object(
             'target', jsonb_build_object(
               'type', 'comment', 'id', c.id, 'post_id', c.post_id, 'status', c.status,
               'body', c.body, 'created_at', c.created_at),
             'author', jsonb_build_object(
               'id', a.id, 'nickname', a.nickname::text, 'role', a.role, 'joined_at', a.created_at,
               'post_count', (select count(*) from public.board_posts x where x.author_id = a.id),
               'comment_count', (select count(*) from public.board_comments x where x.author_id = a.id),
               'sanction_count', (select count(*) from public.user_sanctions s where s.user_id = a.id))
           )
      into result
      from public.board_comments c join public.profiles a on a.id = c.author_id
     where c.id = p_target_id;
  else
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  if result is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  return result || jsonb_build_object(
    'reports', coalesce((
      select jsonb_agg(jsonb_build_object('reason', r.reason, 'detail', r.detail, 'status', r.status, 'created_at', r.created_at)
                       order by r.created_at)
        from public.board_reports r
       where r.target_type = p_target_type and r.target_id = p_target_id), '[]'::jsonb));
end;
$$;

-- ── 게시판 목록(운영자용: 숨김·삭제 글도 보인다) ─────────────────────────

-- p_status null이면 전체. p_reported_only면 열린 신고가 있는 글만. p_query는 제목 부분 일치.
create function public.admin_list_posts(
  p_status text,
  p_category text,
  p_query text,
  p_reported_only boolean,
  p_limit integer,
  p_offset integer
)
returns table (
  id bigint,
  title text,
  category text,
  status text,
  pinned boolean,
  author_nickname text,
  views integer,
  likes_count integer,
  comment_count integer,
  open_report_count integer,
  created_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_staff();
  return query
  select p.id, p.title, p.category, p.status, p.pinned,
         (select pr.nickname::text from public.profiles pr where pr.id = p.author_id),
         p.views, p.likes_count, p.comment_count,
         (select count(*)::integer from public.board_reports r
           where r.target_type = 'post' and r.target_id = p.id and r.status = 'open'),
         p.created_at,
         (count(*) over ())::bigint
    from public.board_posts p
   where (p_status is null or p.status = p_status)
     and (p_category is null or p.category = p_category)
     and (p_query is null or p_query = '' or p.title ilike '%' || replace(replace(p_query, '%', ''), '_', '') || '%')
     and (not coalesce(p_reported_only, false) or exists (
           select 1 from public.board_reports r
            where r.target_type = 'post' and r.target_id = p.id and r.status = 'open'))
   order by p.created_at desc
   limit greatest(least(p_limit, 100), 1)
  offset greatest(p_offset, 0);
end;
$$;

create function public.admin_list_comments(
  p_status text,
  p_query text,
  p_reported_only boolean,
  p_limit integer,
  p_offset integer
)
returns table (
  id bigint,
  post_id bigint,
  body_excerpt text,
  status text,
  author_nickname text,
  likes_count integer,
  open_report_count integer,
  created_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_staff();
  return query
  select c.id, c.post_id, left(c.body, 120), c.status,
         (select pr.nickname::text from public.profiles pr where pr.id = c.author_id),
         c.likes_count,
         (select count(*)::integer from public.board_reports r
           where r.target_type = 'comment' and r.target_id = c.id and r.status = 'open'),
         c.created_at,
         (count(*) over ())::bigint
    from public.board_comments c
   where (p_status is null or c.status = p_status)
     and (p_query is null or p_query = '' or c.body ilike '%' || replace(replace(p_query, '%', ''), '_', '') || '%')
     and (not coalesce(p_reported_only, false) or exists (
           select 1 from public.board_reports r
            where r.target_type = 'comment' and r.target_id = c.id and r.status = 'open'))
   order by c.created_at desc
   limit greatest(least(p_limit, 100), 1)
  offset greatest(p_offset, 0);
end;
$$;

-- ── 수신함 상태 ────────────────────────────────────────────────────────

-- p_kind: error_report | course_request | contact. p_status는 종류마다 허용값이 다르다.
create function public.admin_set_inbox_status(p_kind text, p_id bigint, p_status text, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  note text := nullif(btrim(coalesce(p_note, '')), '');
  prev text;
begin
  perform private.require_staff();
  if note is not null and char_length(note) > 500 then
    raise exception 'invalid_note' using errcode = '22023';
  end if;

  if p_kind = 'error_report' then
    if p_status not in ('new', 'triaged', 'fixed', 'wontfix', 'duplicate') then
      raise exception 'invalid_status' using errcode = '22023';
    end if;
    select status into prev from public.error_reports where id = p_id for update;
    if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
    update public.error_reports
       set status = p_status, admin_note = coalesce(note, admin_note), handled_by = case when p_status = 'new' then null else (select auth.uid()) end,
           handled_at = case when p_status = 'new' then null else now() end
     where id = p_id;
  elsif p_kind = 'course_request' then
    if p_status not in ('new', 'planned', 'done', 'rejected', 'duplicate') then
      raise exception 'invalid_status' using errcode = '22023';
    end if;
    select status into prev from public.course_requests where id = p_id for update;
    if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
    update public.course_requests
       set status = p_status, admin_note = coalesce(note, admin_note), handled_by = case when p_status = 'new' then null else (select auth.uid()) end,
           handled_at = case when p_status = 'new' then null else now() end
     where id = p_id;
  elsif p_kind = 'contact' then
    if p_status not in ('new', 'in_progress', 'done', 'spam') then
      raise exception 'invalid_status' using errcode = '22023';
    end if;
    select status into prev from public.contact_messages where id = p_id for update;
    if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
    update public.contact_messages
       set status = p_status, admin_note = coalesce(note, admin_note), handled_by = case when p_status = 'new' then null else (select auth.uid()) end,
           handled_at = case when p_status = 'new' then null else now() end
     where id = p_id;
  else
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  perform private.write_audit(
    'inbox.set_status', p_kind, p_id::text,
    jsonb_build_object('status', prev), jsonb_build_object('status', p_status), note
  );
end;
$$;

-- 사이드바 뱃지용 미처리 건수를 한 번에.
create function public.admin_sidebar_counts()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_staff();
  return jsonb_build_object(
    'reports', (select count(*) from (
                  select 1 from public.board_reports where status = 'open' group by target_type, target_id) t),
    'error_reports', (select count(*) from public.error_reports where status = 'new'),
    'course_requests', (select count(*) from public.course_requests where status = 'new'),
    'contact', (select count(*) from public.contact_messages where status = 'new')
  );
end;
$$;

-- ── 신고 3명 자동 숨김(Q5) ──────────────────────────────────────────────
-- 서로 다른 신고자 3명(가입 24시간 미만 계정 제외)이 신고하면 글·댓글을 hidden으로 바꾼다.
-- 운영자가 복구(visible)한 뒤에는 그 이후에 들어온 신고만 센다 → 같은 신고로 다시 숨기지 않는다.
create function private.auto_hide_on_report()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  last_restore timestamptz;
  qualified integer;
  cur text;
begin
  select max(a.created_at) into last_restore
    from public.admin_audit_logs a
   where a.target_type = new.target_type
     and a.target_id = new.target_id::text
     and a.action in ('post.set_status', 'comment.set_status')
     and a.after ->> 'status' = 'visible';

  select count(distinct r.reporter_id)::integer into qualified
    from public.board_reports r
    join public.profiles pr on pr.id = r.reporter_id
   where r.target_type = new.target_type
     and r.target_id = new.target_id
     and r.status <> 'dismissed'
     and r.created_at > coalesce(last_restore, '-infinity'::timestamptz)
     and pr.created_at <= r.created_at - interval '24 hours'
     and r.reporter_id is distinct from (
       case when new.target_type = 'post'
         then (select p.author_id from public.board_posts p where p.id = new.target_id)
         else (select c.author_id from public.board_comments c where c.id = new.target_id)
       end);

  if qualified < 3 then
    return null;
  end if;

  if new.target_type = 'post' then
    select status into cur from public.board_posts where id = new.target_id;
    if cur = 'visible' then
      update public.board_posts set status = 'hidden' where id = new.target_id;
      perform private.write_audit_system('post.auto_hide', 'post', new.target_id::text,
        jsonb_build_object('status', 'visible'), jsonb_build_object('status', 'hidden'), '서로 다른 3명 신고');
    end if;
  else
    select status into cur from public.board_comments where id = new.target_id;
    if cur = 'visible' then
      update public.board_comments set status = 'hidden' where id = new.target_id;
      perform private.write_audit_system('comment.auto_hide', 'comment', new.target_id::text,
        jsonb_build_object('status', 'visible'), jsonb_build_object('status', 'hidden'), '서로 다른 3명 신고');
    end if;
  end if;
  return null;
end;
$$;
revoke all on function private.auto_hide_on_report() from public, anon, authenticated;

-- 시스템(자동 처분) 감사 로그: actor_id를 비워 둔다.
create function private.write_audit_system(
  p_action text, p_target_type text, p_target_id text, p_before jsonb, p_after jsonb, p_note text
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, before, after, note)
  values (null, p_action, p_target_type, p_target_id, p_before, p_after, p_note);
$$;
revoke all on function private.write_audit_system(text, text, text, jsonb, jsonb, text) from public, anon, authenticated;

create trigger board_reports_auto_hide
  after insert on public.board_reports
  for each row execute function private.auto_hide_on_report();

-- ── 실행 권한: 로그인 사용자만(함수 안에서 운영자를 다시 확인한다) ───────

revoke all on function public.admin_set_post_status(bigint, text, text) from public, anon;
revoke all on function public.admin_set_comment_status(bigint, text, text) from public, anon;
revoke all on function public.admin_set_post_pinned(bigint, boolean, text) from public, anon;
revoke all on function public.admin_resolve_report(text, bigint, text, text) from public, anon;
revoke all on function public.admin_list_report_targets(text, integer, integer) from public, anon;
revoke all on function public.admin_report_detail(text, bigint) from public, anon;
revoke all on function public.admin_list_posts(text, text, text, boolean, integer, integer) from public, anon;
revoke all on function public.admin_list_comments(text, text, boolean, integer, integer) from public, anon;
revoke all on function public.admin_set_inbox_status(text, bigint, text, text) from public, anon;
revoke all on function public.admin_sidebar_counts() from public, anon;

grant execute on function public.admin_set_post_status(bigint, text, text) to authenticated;
grant execute on function public.admin_set_comment_status(bigint, text, text) to authenticated;
grant execute on function public.admin_set_post_pinned(bigint, boolean, text) to authenticated;
grant execute on function public.admin_resolve_report(text, bigint, text, text) to authenticated;
grant execute on function public.admin_list_report_targets(text, integer, integer) to authenticated;
grant execute on function public.admin_report_detail(text, bigint) to authenticated;
grant execute on function public.admin_list_posts(text, text, text, boolean, integer, integer) to authenticated;
grant execute on function public.admin_list_comments(text, text, boolean, integer, integer) to authenticated;
grant execute on function public.admin_set_inbox_status(text, bigint, text, text) to authenticated;
grant execute on function public.admin_sidebar_counts() to authenticated;

-- ── 신고 테이블 직접 접근 차단 ──────────────────────────────────────────
-- 0003은 운영자에게 board_reports 전체 조회·상태 변경을 열어 두었다. 이러면 PostgREST로 신고자 id를 읽거나
-- 감사 로그 없이 신고를 닫을 수 있다. 운영자 조회·처리는 위 admin_* 함수로만 하게 막는다.
-- 일반 회원은 본인 신고만 조회(중복 신고 확인용)한다.
drop policy "reports_select_own_or_staff" on public.board_reports;
create policy "reports_select_own" on public.board_reports
  for select to authenticated
  using (reporter_id = (select auth.uid()));
drop policy "reports_update_staff" on public.board_reports;
revoke update on public.board_reports from authenticated;

-- ── 접속자 확인 ────────────────────────────────────────────────────────
-- 앱 가드(requireStaff)가 role을 읽는 통로. profiles.role 열은 사용자에게 열려 있지 않으므로 함수로만 돌려준다.
-- 로그인하지 않았거나 프로필이 없으면 null.
create function public.admin_whoami()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
           'id', p.id,
           'role', p.role,
           'nickname', p.nickname::text,
           'email_confirmed', (select private.is_email_confirmed()))
    from public.profiles p
   where p.id = (select auth.uid());
$$;
revoke all on function public.admin_whoami() from public, anon;
grant execute on function public.admin_whoami() to authenticated;

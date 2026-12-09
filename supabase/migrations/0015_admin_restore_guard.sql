-- 0015: 작성자가 직접 삭제한 글·댓글은 운영자가 복구(또는 다른 상태로 변경)할 수 없다.
--
-- 판정(열 추가 없음): 대상이 status='deleted'이고, 그 대상의 가장 최근 set_status 감사 행의 after.status가
-- 'deleted'가 아니면(감사 행이 없거나 visible/hidden이면) 작성자 삭제다. 운영자가 숨기거나 삭제하면 항상
-- admin_audit_logs에 post.set_status / comment.set_status가 남고, 작성자 삭제(0010 RPC나 직접 update)에는 남지 않는다.
-- 운영자가 복구한 뒤 작성자가 다시 지우면 마지막 감사가 visible이라 작성자 삭제로 판정된다.
-- 본문 영구 파기로 행을 비우더라도 감사 로그(대상 id)만으로 판정되므로 깨지지 않는다.

create function private.is_author_deleted(p_target_type text, p_id bigint)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  cur text;
  last_status text;
begin
  if p_target_type = 'post' then
    select status into cur from public.board_posts where id = p_id;
  elsif p_target_type = 'comment' then
    select status into cur from public.board_comments where id = p_id;
  else
    return false;
  end if;
  if cur is distinct from 'deleted' then
    return false;
  end if;
  select a.after ->> 'status' into last_status
    from public.admin_audit_logs a
   where a.target_type = p_target_type
     and a.target_id = p_id::text
     and a.action in ('post.set_status', 'comment.set_status')
   order by a.created_at desc, a.id desc
   limit 1;
  return last_status is distinct from 'deleted';
end;
$$;
revoke all on function private.is_author_deleted(text, bigint) from public, anon, authenticated;

create or replace function public.admin_set_post_status(p_post_id bigint, p_status text, p_reason text)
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

  if prev = 'deleted' and p_status <> 'deleted' and private.is_author_deleted('post', p_post_id) then
    raise exception 'author_deleted' using errcode = 'P0001';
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

create or replace function public.admin_set_comment_status(p_comment_id bigint, p_status text, p_reason text)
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

  if prev = 'deleted' and p_status <> 'deleted' and private.is_author_deleted('comment', p_comment_id) then
    raise exception 'author_deleted' using errcode = 'P0001';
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

create or replace function public.admin_report_detail(p_target_type text, p_target_id bigint)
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
               'title', p.title, 'body', p.body, 'prompt_block', p.prompt_block, 'created_at', p.created_at,
               'author_deleted', private.is_author_deleted('post', p.id)),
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
               'body', c.body, 'created_at', c.created_at,
               'author_deleted', private.is_author_deleted('comment', c.id)),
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

drop function public.admin_list_report_targets(text, integer, integer);
drop function public.admin_list_posts(text, text, text, boolean, integer, integer);
drop function public.admin_list_comments(text, text, boolean, integer, integer);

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
  author_deleted boolean,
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
         private.is_author_deleted(f.tt, f.tid),
         f.total
    from filtered f
    left join public.board_posts p on f.tt = 'post' and p.id = f.tid
    left join public.board_comments c on f.tt = 'comment' and c.id = f.tid
   order by (f.privacy_n > 0) desc, f.n desc, f.first_at asc
   limit greatest(least(p_limit, 100), 1)
  offset greatest(p_offset, 0);
end;
$$;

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
  author_deleted boolean,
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
         (p.status = 'deleted' and private.is_author_deleted('post', p.id)),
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
  author_deleted boolean,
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
         (c.status = 'deleted' and private.is_author_deleted('comment', c.id)),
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

revoke all on function public.admin_list_report_targets(text, integer, integer) from public, anon;
revoke all on function public.admin_list_posts(text, text, text, boolean, integer, integer) from public, anon;
revoke all on function public.admin_list_comments(text, text, boolean, integer, integer) from public, anon;
grant execute on function public.admin_list_report_targets(text, integer, integer) to authenticated;
grant execute on function public.admin_list_posts(text, text, text, boolean, integer, integer) to authenticated;
grant execute on function public.admin_list_comments(text, text, boolean, integer, integer) to authenticated;

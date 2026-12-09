-- 0023: 회원 관리·제재. 목록·상세 조회, 경고·글쓰기 정지·정지 해제, 글쓰기 정지 강제.
-- 이메일은 어디에서도 내보내지 않는다. 모든 처분은 감사 로그를 같은 트랜잭션에 남긴다.
-- 제재 대상 보호: 본인은 불가, 관리자는 불가, 운영진(moderator)은 관리자만 제재할 수 있다.

-- ===== 글쓰기 정지 강제 =====
-- 0012에서 열과 판별 함수만 만들었고 아직 어디에도 연결하지 않았다. 글·댓글 작성과 글 수정을 막는다.
-- 본인 글 삭제(status 변경)는 막지 않는다.
create function private.guard_write_ban()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select private.is_write_banned()) then
    raise exception 'board_write_banned' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_write_ban() from public, anon, authenticated;

create trigger board_posts_guard_write_ban_insert
  before insert on public.board_posts
  for each row execute function private.guard_write_ban();
create trigger board_comments_guard_write_ban_insert
  before insert on public.board_comments
  for each row execute function private.guard_write_ban();
create trigger board_posts_guard_write_ban_update
  before update of title, body, prompt_block on public.board_posts
  for each row execute function private.guard_write_ban();

-- ===== 대상 보호 =====
create function private.assert_can_sanction(p_user_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor_role text;
  target_role text;
begin
  select p.role into actor_role from public.profiles p where p.id = (select auth.uid());
  select p.role into target_role from public.profiles p where p.id = p_user_id;
  if target_role is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if p_user_id = (select auth.uid()) or target_role = 'admin' or (target_role = 'moderator' and actor_role <> 'admin') then
    raise exception 'forbidden_target' using errcode = 'P0001';
  end if;
end;
$$;
revoke all on function private.assert_can_sanction(uuid) from public, anon, authenticated;

-- ===== 목록 =====
-- p_filter: all | sanctioned(지금 글쓰기 정지 중) | staff(운영진) | recent(최근 7일 가입)
create function public.admin_list_members(p_filter text, p_query text, p_limit integer, p_offset integer)
returns table (
  user_id uuid,
  nickname text,
  role text,
  joined_at timestamptz,
  last_seen_at timestamptz,
  post_count bigint,
  comment_count bigint,
  ban_until timestamptz,
  sanction_count bigint,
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
  if p_filter is null or p_filter not in ('all', 'sanctioned', 'staff', 'recent') then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  if v_q is not null then
    v_q := left(v_q, 100);
  end if;
  return query
  with base as (
    select p.id as uid, p.nickname::text as nick, p.role as prole, p.created_at as joined,
           u.last_sign_in_at as seen,
           case when p.write_banned_until > now() then p.write_banned_until else null end as banned
      from public.profiles p
      left join auth.users u on u.id = p.id
     where (case p_filter
              when 'sanctioned' then p.write_banned_until > now()
              when 'staff' then p.role in ('moderator', 'admin')
              when 'recent' then p.created_at > now() - interval '7 days'
              else true
            end)
       and (v_q is null or p.nickname::text ilike '%' || v_q || '%' or p.id::text ilike v_q || '%')
  )
  select b.uid, b.nick, b.prole, b.joined, b.seen,
         (select count(*) from public.board_posts bp where bp.author_id = b.uid and bp.status <> 'deleted'),
         (select count(*) from public.board_comments bc where bc.author_id = b.uid and bc.status <> 'deleted'),
         b.banned,
         (select count(*) from public.user_sanctions s where s.user_id = b.uid and s.kind in ('warn', 'write_ban')),
         (count(*) over ())::bigint
    from base b
   order by coalesce(b.seen, b.joined) desc, b.uid
   limit greatest(least(p_limit, 100), 1)
  offset greatest(p_offset, 0);
end;
$$;
revoke all on function public.admin_list_members(text, text, integer, integer) from public, anon;
grant execute on function public.admin_list_members(text, text, integer, integer) to authenticated;

-- 탭 건수
create function public.admin_member_counts()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_staff();
  return jsonb_build_object(
    'all', (select count(*) from public.profiles),
    'sanctioned', (select count(*) from public.profiles where write_banned_until > now()),
    'staff', (select count(*) from public.profiles where role in ('moderator', 'admin')),
    'recent', (select count(*) from public.profiles where created_at > now() - interval '7 days')
  );
end;
$$;
revoke all on function public.admin_member_counts() from public, anon;
grant execute on function public.admin_member_counts() to authenticated;

-- ===== 상세 =====
create function public.admin_member_detail(p_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  m record;
begin
  perform private.require_staff();
  select p.id, p.nickname::text as nick, p.role, p.created_at,
         case when p.write_banned_until > now() then p.write_banned_until else null end as banned
    into m from public.profiles p where p.id = p_user_id;
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'id', m.id,
    'nickname', m.nick,
    'role', m.role,
    'joined_at', m.created_at,
    'ban_until', m.banned,
    'protected', (m.role = 'admin' or p_user_id = (select auth.uid())
                  or (m.role = 'moderator' and not private.is_admin())),
    'post_count', (select count(*) from public.board_posts where author_id = p_user_id and status <> 'deleted'),
    'comment_count', (select count(*) from public.board_comments where author_id = p_user_id and status <> 'deleted'),
    'sanctions', coalesce((
      select jsonb_agg(jsonb_build_object('kind', s.kind, 'reason', s.reason, 'until', s.until, 'created_at', s.created_at)
                       order by s.created_at desc)
        from (select * from public.user_sanctions
               where user_id = p_user_id and kind in ('warn', 'write_ban', 'unban')
               order by created_at desc limit 20) s
    ), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.admin_member_detail(uuid) from public, anon;
grant execute on function public.admin_member_detail(uuid) to authenticated;

-- ===== 제재 적용: 경고(warn) · 글쓰기 정지(write_ban, 1·3·7·30일) =====
create function public.admin_apply_sanction(p_user_id uuid, p_kind text, p_days integer, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  reason text;
  prev timestamptz;
  new_until timestamptz;
begin
  perform private.require_staff();
  reason := private.clean_reason(p_reason);
  if p_kind not in ('warn', 'write_ban') then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  perform private.assert_can_sanction(p_user_id);

  if p_kind = 'warn' then
    insert into public.user_sanctions (user_id, kind, reason, actor_id)
    values (p_user_id, 'warn', reason, (select auth.uid()));
    perform private.write_audit('member.warn', 'member', p_user_id::text, null, jsonb_build_object('kind', 'warn'), reason);
    return;
  end if;

  if p_days is null or p_days not in (1, 3, 7, 30) then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  select write_banned_until into prev from public.profiles where id = p_user_id for update;
  new_until := now() + make_interval(days => p_days);
  update public.profiles set write_banned_until = new_until, ban_reason = reason where id = p_user_id;
  insert into public.user_sanctions (user_id, kind, reason, until, actor_id)
  values (p_user_id, 'write_ban', reason, new_until, (select auth.uid()));
  perform private.write_audit(
    'member.write_ban', 'member', p_user_id::text,
    jsonb_build_object('until', prev), jsonb_build_object('until', new_until, 'days', p_days), reason
  );
end;
$$;
revoke all on function public.admin_apply_sanction(uuid, text, integer, text) from public, anon;
grant execute on function public.admin_apply_sanction(uuid, text, integer, text) to authenticated;

-- ===== 정지 해제 =====
create function public.admin_lift_ban(p_user_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  reason text;
  prev timestamptz;
begin
  perform private.require_staff();
  reason := private.clean_reason(p_reason);
  perform private.assert_can_sanction(p_user_id);
  select write_banned_until into prev from public.profiles where id = p_user_id for update;
  if prev is null or prev <= now() then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  update public.profiles set write_banned_until = null, ban_reason = null where id = p_user_id;
  insert into public.user_sanctions (user_id, kind, reason, actor_id)
  values (p_user_id, 'unban', reason, (select auth.uid()));
  perform private.write_audit(
    'member.unban', 'member', p_user_id::text, jsonb_build_object('until', prev), jsonb_build_object('until', null), reason
  );
end;
$$;
revoke all on function public.admin_lift_ban(uuid, text) from public, anon;
grant execute on function public.admin_lift_ban(uuid, text) to authenticated;

-- 0024: 회원 관리 보완(0023 이후). 영구 정지, 정지 범위 확대(댓글 수정·신고), 역할 변경(관리자만),
-- 이메일은 관리자에게만, 내 정지 상태 조회.

-- ===== 정지 범위 확대 =====
create trigger board_comments_guard_write_ban_update
  before update of body on public.board_comments
  for each row execute function private.guard_write_ban();
create trigger board_reports_guard_write_ban_insert
  before insert on public.board_reports
  for each row execute function private.guard_write_ban();

-- ===== 역할 변경 통로 =====
-- profiles의 role은 어떤 경로로도 안 바뀐다(0006). 이 함수 안에서만(플래그 + 클라이언트 역할이 아닐 때) 허용한다.
create or replace function private.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.deleted_at is not null and old.deleted_at is null then
    new.id := old.id;
    new.created_at := old.created_at;
    return new;
  end if;
  if new.nickname is distinct from old.nickname then
    if old.nickname_changed_at is not null
       and old.nickname_changed_at > now() - interval '30 days' then
      raise exception 'nickname_change_too_soon' using errcode = 'P0001';
    end if;
    new.nickname_changed_at := now();
  end if;
  if not (
    coalesce(current_setting('private.allow_role_change', true), '') = 'on'
    and current_user not in ('authenticated', 'anon', 'authenticator')
  ) then
    new.role := old.role;
  end if;
  new.id := old.id;
  new.created_at := old.created_at;
  new.deleted_at := old.deleted_at;
  return new;
end;
$$;

create function public.admin_set_role(p_user_id uuid, p_role text, p_reason text)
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
  if not (select private.is_admin()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  reason := private.clean_reason(p_reason);
  if p_role is null or p_role not in ('member', 'moderator', 'admin') then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  if p_user_id = (select auth.uid()) then
    raise exception 'forbidden_target' using errcode = 'P0001';
  end if;
  select role into prev from public.profiles where id = p_user_id for update;
  if prev is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if prev = p_role then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  -- 마지막 관리자를 강등하지 않는다(실행자가 관리자라 보통 남지만, 규칙을 DB에 명시한다).
  if prev = 'admin' and (select count(*) from public.profiles where role = 'admin' and id <> p_user_id) < 1 then
    raise exception 'last_admin' using errcode = 'P0001';
  end if;

  perform set_config('private.allow_role_change', 'on', true);
  update public.profiles set role = p_role where id = p_user_id;
  perform set_config('private.allow_role_change', 'off', true);

  insert into public.user_sanctions (user_id, kind, reason, actor_id)
  values (p_user_id, 'role_change', reason, (select auth.uid()));
  perform private.write_audit(
    'member.set_role', 'member', p_user_id::text,
    jsonb_build_object('role', prev), jsonb_build_object('role', p_role), reason
  );
end;
$$;
revoke all on function public.admin_set_role(uuid, text, text) from public, anon;
grant execute on function public.admin_set_role(uuid, text, text) to authenticated;

-- ===== 영구 정지: p_days = 0 이면 영구(write_banned_until = 'infinity') =====
create or replace function public.admin_apply_sanction(p_user_id uuid, p_kind text, p_days integer, p_reason text)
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

  if p_days is null or p_days not in (0, 1, 3, 7, 30) then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  select write_banned_until into prev from public.profiles where id = p_user_id for update;
  new_until := case when p_days = 0 then 'infinity'::timestamptz else now() + make_interval(days => p_days) end;
  update public.profiles set write_banned_until = new_until, ban_reason = reason where id = p_user_id;
  insert into public.user_sanctions (user_id, kind, reason, until, actor_id)
  values (p_user_id, 'write_ban', reason, new_until, (select auth.uid()));
  perform private.write_audit(
    'member.write_ban', 'member', p_user_id::text,
    jsonb_build_object('until', prev), jsonb_build_object('until', new_until, 'days', p_days), reason
  );
end;
$$;

-- ===== 이메일은 관리자에게만 =====
drop function public.admin_list_members(text, text, integer, integer);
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
  total_count bigint,
  email text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_q text := nullif(btrim(replace(replace(replace(coalesce(p_query, ''), chr(92), ''), '%', ''), '_', '')), '');
  v_admin boolean;
begin
  perform private.require_staff();
  v_admin := (select private.is_admin());
  if p_filter is null or p_filter not in ('all', 'sanctioned', 'staff', 'recent') then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  if v_q is not null then
    v_q := left(v_q, 100);
  end if;
  return query
  with base as (
    select p.id as uid, p.nickname::text as nick, p.role as prole, p.created_at as joined,
           u.last_sign_in_at as seen, u.email::text as mail,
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
         (count(*) over ())::bigint,
         case when v_admin then b.mail else null end
    from base b
   order by coalesce(b.seen, b.joined) desc, b.uid
   limit greatest(least(p_limit, 100), 1)
  offset greatest(p_offset, 0);
end;
$$;
revoke all on function public.admin_list_members(text, text, integer, integer) from public, anon;
grant execute on function public.admin_list_members(text, text, integer, integer) to authenticated;

create or replace function public.admin_member_detail(p_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  m record;
  v_admin boolean;
begin
  perform private.require_staff();
  v_admin := (select private.is_admin());
  select p.id, p.nickname::text as nick, p.role, p.created_at, u.email::text as mail,
         case when p.write_banned_until > now() then p.write_banned_until else null end as banned
    into m from public.profiles p left join auth.users u on u.id = p.id where p.id = p_user_id;
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'id', m.id,
    'nickname', m.nick,
    'role', m.role,
    'email', case when v_admin then m.mail else null end,
    'viewer_is_admin', v_admin,
    'is_self', p_user_id = (select auth.uid()),
    'joined_at', m.created_at,
    'ban_until', m.banned,
    'protected', (m.role = 'admin' or p_user_id = (select auth.uid())
                  or (m.role = 'moderator' and not v_admin)),
    'post_count', (select count(*) from public.board_posts where author_id = p_user_id and status <> 'deleted'),
    'comment_count', (select count(*) from public.board_comments where author_id = p_user_id and status <> 'deleted'),
    'sanctions', coalesce((
      select jsonb_agg(jsonb_build_object('kind', s.kind, 'reason', s.reason, 'until', s.until, 'created_at', s.created_at)
                       order by s.created_at desc)
        from (select * from public.user_sanctions
               where user_id = p_user_id and kind in ('warn', 'write_ban', 'unban', 'role_change')
               order by created_at desc limit 20) s
    ), '[]'::jsonb)
  );
end;
$$;

-- ===== 내 정지 상태(게시판 안내용). 없으면 null =====
create function public.my_write_ban_status()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('until', p.write_banned_until, 'permanent', p.write_banned_until = 'infinity'::timestamptz)
    from public.profiles p
   where p.id = (select auth.uid()) and p.write_banned_until is not null and p.write_banned_until > now();
$$;
revoke all on function public.my_write_ban_status() from public, anon;
grant execute on function public.my_write_ban_status() to authenticated;

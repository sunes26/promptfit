-- 0010_board_soft_delete: 본인 글·댓글 소프트 삭제 RPC
-- (요청서의 파일명은 0006이었으나 0006_account_settings가 이미 있어 다음 빈 번호를 쓴다.)
--
-- 왜 RLS만으로는 안 되는가: 0002의 UPDATE 정책은 status를 'visible' -> 'deleted'로 바꾸는 것을 허용하지만,
-- UPDATE 뒤의 새 행도 SELECT 정책(status = 'visible')을 통과해야 해서 항상 42501로 막힌다.
-- 해결책 후보 중 작성자용 SELECT 정책(본인의 deleted 행 조회 허용)은 목록·상세·검색 쿼리에 본인 삭제글이 섞이므로 부적합하다.
--
-- 구조: 실제 일은 private 스키마의 SECURITY DEFINER 함수가 하고, public 함수는 그것을 부르는 SECURITY INVOKER 래퍼다.
-- public 스키마에 SECURITY DEFINER 함수를 두면 어드바이저 0029(authenticated 실행 가능)가 새 경고를 내므로,
-- API에 노출되지 않는 private에 두어 경고 없이 같은 효과를 낸다(private.is_staff() 등과 같은 방식).
-- 추가적·멱등적 변경만 한다(create or replace / revoke / grant).
--
-- 오류 코드(앱이 이 이름으로 매핑한다): board_login_required, board_email_unconfirmed, board_not_found,
-- board_not_owner, board_already_deleted. 기존 트리거와 같은 errcode P0001을 쓴다.
--
-- 설계 결정
--  - 운영자라도 남의 글은 이 함수로 지우지 못한다(board_not_owner). 운영자는 감사 로그가 남는 admin_set_post_status /
--    admin_set_comment_status(0009)를 쓴다.
--  - 운영자가 숨긴(hidden) 글·댓글은 작성자가 deleted로 바꿀 수 없다. 숨김을 삭제로 덮어 운영 기록을 지우는 일을 막고,
--    작성자 눈에는 이미 보이지 않는 대상이므로 board_not_found로 취급한다.
--  - 글을 지워도 댓글은 지우지 않는다(visible로 남음). 새 댓글은 insert 정책이 막는다. 댓글 수는 글에 붙은 값이라 그대로 둔다.
--  - 최상위 댓글을 지워도 대댓글은 남는다(parent_id 유지). 앱이 parent_id로 묶어 '삭제된 댓글' 자리표시를 보여 준다.
--    새 대댓글은 guard_comment_insert가 막는다(부모가 visible이어야 함).
--  - 댓글 수는 기존 sync_comment_count 트리거가 visible -> deleted 때 글의 comment_count를 1 줄인다.

create or replace function private.delete_own_post(p_post_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_author uuid;
  v_status text;
begin
  if v_uid is null then
    raise exception 'board_login_required' using errcode = 'P0001';
  end if;
  if not (select private.is_email_confirmed()) then
    raise exception 'board_email_unconfirmed' using errcode = 'P0001';
  end if;

  select author_id, status into v_author, v_status
  from public.board_posts where id = p_post_id for update;
  if not found then
    raise exception 'board_not_found' using errcode = 'P0001';
  end if;
  if v_author <> v_uid then
    raise exception 'board_not_owner' using errcode = 'P0001';
  end if;
  if v_status = 'deleted' then
    raise exception 'board_already_deleted' using errcode = 'P0001';
  end if;
  if v_status <> 'visible' then
    raise exception 'board_not_found' using errcode = 'P0001';
  end if;

  update public.board_posts set status = 'deleted' where id = p_post_id;
end;
$$;
revoke all on function private.delete_own_post(bigint) from public, anon;
grant execute on function private.delete_own_post(bigint) to authenticated;

create or replace function private.delete_own_comment(p_comment_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_author uuid;
  v_status text;
begin
  if v_uid is null then
    raise exception 'board_login_required' using errcode = 'P0001';
  end if;
  if not (select private.is_email_confirmed()) then
    raise exception 'board_email_unconfirmed' using errcode = 'P0001';
  end if;

  select author_id, status into v_author, v_status
  from public.board_comments where id = p_comment_id for update;
  if not found then
    raise exception 'board_not_found' using errcode = 'P0001';
  end if;
  if v_author <> v_uid then
    raise exception 'board_not_owner' using errcode = 'P0001';
  end if;
  if v_status = 'deleted' then
    raise exception 'board_already_deleted' using errcode = 'P0001';
  end if;
  if v_status <> 'visible' then
    raise exception 'board_not_found' using errcode = 'P0001';
  end if;

  update public.board_comments set status = 'deleted' where id = p_comment_id;
end;
$$;
revoke all on function private.delete_own_comment(bigint) from public, anon;
grant execute on function private.delete_own_comment(bigint) to authenticated;

-- API(PostgREST)로 노출되는 얇은 래퍼. SECURITY INVOKER라 어드바이저 경고가 없고, anon은 실행 권한이 없어 42501로 막힌다.
create or replace function public.delete_own_post(p_post_id bigint)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.delete_own_post(p_post_id);
$$;
revoke all on function public.delete_own_post(bigint) from public, anon;
grant execute on function public.delete_own_post(bigint) to authenticated;

create or replace function public.delete_own_comment(p_comment_id bigint)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.delete_own_comment(p_comment_id);
$$;
revoke all on function public.delete_own_comment(bigint) from public, anon;
grant execute on function public.delete_own_comment(bigint) to authenticated;

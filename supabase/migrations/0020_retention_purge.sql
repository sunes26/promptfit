-- 0020: 보관 기간이 지난 데이터 자동 정리.
--
-- 보관 기간
--   삭제된 글·댓글 본문        삭제 후 30일   → 행은 남기고 내용만 지운다(댓글 수·대댓글 구조 유지, 신고·감사 기록의 대상 id 유지)
--   신고(처리 끝난 것)         1년
--   제재 기록(경고·쓰기 제한)   1년           (권한 변경 기록 role_change는 지우지 않는다)
--   감사 로그                  1년
--   문의 본문·답변 이메일       처리 완료(done·spam) 후 90일
--   오류 제보·강의 요청         처리한 것만 접수 후 1년(새 건은 지우지 않는다)
--
-- 0015의 '작성자 삭제' 판정은 감사 로그의 마지막 상태 기록에 기대는데, 판정은 status = 'deleted'인 행에만 쓰이고
-- 본문을 지운 뒤에는 복구 자체가 막히므로(아래 트리거) 감사 로그가 1년 뒤 사라져도 어긋나지 않는다.

alter table public.board_posts
  add column deleted_at timestamptz,
  add column purged_at timestamptz;
alter table public.board_comments
  add column deleted_at timestamptz,
  add column purged_at timestamptz;

-- 이미 삭제된 행은 마지막으로 바뀐 때를 삭제 시각으로 본다(댓글은 작성 시각).
update public.board_posts set deleted_at = updated_at where status = 'deleted' and deleted_at is null;
update public.board_comments set deleted_at = created_at where status = 'deleted' and deleted_at is null;

create index board_posts_deleted_idx on public.board_posts (deleted_at) where status = 'deleted' and purged_at is null;
create index board_comments_deleted_idx on public.board_comments (deleted_at) where status = 'deleted' and purged_at is null;

-- status가 바뀔 때 삭제 시각을 맞춘다. 본문을 지운 행은 되살릴 수 없다.
create function private.track_deleted_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    if new.status = 'deleted' then
      new.deleted_at := now();
    else
      if old.purged_at is not null then
        raise exception 'content_purged' using errcode = 'P0001';
      end if;
      new.deleted_at := null;
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.track_deleted_at() from public, anon, authenticated;

create trigger board_posts_track_deleted_at
  before update of status on public.board_posts
  for each row execute function private.track_deleted_at();
create trigger board_comments_track_deleted_at
  before update of status on public.board_comments
  for each row execute function private.track_deleted_at();

-- 정리 본체. 지운 건수를 돌려주고, 하나라도 지웠으면 시스템 기록(actor 없음)을 감사 로그에 남긴다.
create function private.run_retention_purge()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  n_posts integer;
  n_comments integer;
  n_reports integer;
  n_sanctions integer;
  n_contact integer;
  n_errors integer;
  n_requests integer;
  n_audit integer;
  result jsonb;
begin
  update public.board_posts
     set title = '삭제된 글', body = '삭제된 글입니다. 보관 기간이 지나 내용을 지웠어요.', prompt_block = null, purged_at = now()
   where status = 'deleted' and purged_at is null and deleted_at < now() - interval '30 days';
  get diagnostics n_posts = row_count;

  update public.board_comments
     set body = '삭제된 댓글', purged_at = now()
   where status = 'deleted' and purged_at is null and deleted_at < now() - interval '30 days';
  get diagnostics n_comments = row_count;

  delete from public.board_reports
   where status <> 'open' and created_at < now() - interval '1 year';
  get diagnostics n_reports = row_count;

  delete from public.user_sanctions
   where kind <> 'role_change' and created_at < now() - interval '1 year';
  get diagnostics n_sanctions = row_count;

  update public.contact_messages
     set body = '(보관 기간이 지나 내용을 지웠어요)', reply_email = null
   where status in ('done', 'spam') and handled_at < now() - interval '90 days'
     and (reply_email is not null or body <> '(보관 기간이 지나 내용을 지웠어요)');
  get diagnostics n_contact = row_count;

  delete from public.error_reports
   where status <> 'new' and created_at < now() - interval '1 year';
  get diagnostics n_errors = row_count;

  delete from public.course_requests
   where status <> 'new' and created_at < now() - interval '1 year';
  get diagnostics n_requests = row_count;

  -- 감사 로그는 마지막에 지운다. 이번 실행 기록은 지운 뒤에 남겨야 바로 사라지지 않는다.
  delete from public.admin_audit_logs
   where created_at < now() - interval '1 year';
  get diagnostics n_audit = row_count;

  result := jsonb_build_object(
    'posts', n_posts, 'comments', n_comments, 'reports', n_reports, 'sanctions', n_sanctions,
    'contact', n_contact, 'error_reports', n_errors, 'course_requests', n_requests, 'audit_logs', n_audit
  );

  if n_posts + n_comments + n_reports + n_sanctions + n_contact + n_errors + n_requests + n_audit > 0 then
    insert into public.admin_audit_logs (actor_id, action, target_type, target_id, after, note)
    values (null, 'retention.purge', 'system', 'retention', result, '보관 기간이 지난 데이터 자동 정리');
  end if;
  return result;
end;
$$;
revoke all on function private.run_retention_purge() from public, anon, authenticated;

-- 하루 한 번(한국 시간 새벽 3시 = 18:00 UTC). pg_cron을 쓸 수 없는 환경이면 일정만 만들지 않고 넘어간다.
do $cron$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('promptfit-retention-purge', '0 18 * * *', 'select private.run_retention_purge()');
  else
    raise notice 'pg_cron을 쓸 수 없어 보관 기간 정리 일정은 만들지 않았어요.';
  end if;
end;
$cron$;

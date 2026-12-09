-- 0022: 정리 기준을 공고된 개인정보처리방침에 맞춘다. 처리 여부와 관계없이 접수일 기준으로 지운다.
--   신고 1년(열린 신고 포함), 오류 제보·강의 요청 1년, 문의 90일(본문·답변 이메일), 제재 1년(권한 변경 기록 role_change는 보존).
create or replace function private.run_retention_purge()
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
   where created_at < now() - interval '1 year';
  get diagnostics n_reports = row_count;

  delete from public.user_sanctions
   where kind <> 'role_change' and created_at < now() - interval '1 year';
  get diagnostics n_sanctions = row_count;

  update public.contact_messages
     set body = '(보관 기간이 지나 내용을 지웠어요)', reply_email = null
   where created_at < now() - interval '90 days'
     and (reply_email is not null or body <> '(보관 기간이 지나 내용을 지웠어요)');
  get diagnostics n_contact = row_count;

  delete from public.error_reports
   where created_at < now() - interval '1 year';
  get diagnostics n_errors = row_count;

  delete from public.course_requests
   where created_at < now() - interval '1 year';
  get diagnostics n_requests = row_count;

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

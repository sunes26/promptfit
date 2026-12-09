-- 0013_inboxes: 오류 제보·강의 요청·문의 저장 테이블(지금까지 서버 메모리에만 있던 데이터를 DB로 옮긴다)
-- 설계: docs/research/admin-design.md 6.2. 추가만 하는 변경이다.
--
-- 저장은 서버 라우트에서 service_role로만 한다(공개 API라서 anon insert 권한을 열지 않는다).
-- 조회는 운영자(staff)만, 상태 변경은 admin_set_inbox_status RPC(0014)로만 한다.

create table public.error_reports (
  id bigint generated always as identity primary key,
  path text not null check (char_length(path) <= 200),
  last_verified date not null,
  category text not null,
  text text not null check (char_length(text) between 1 and 5000),
  status text not null default 'new' check (status in ('new', 'triaged', 'fixed', 'wontfix', 'duplicate')),
  admin_note text check (admin_note is null or char_length(admin_note) <= 1000),
  handled_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  handled_at timestamptz
);
create index error_reports_status_created_idx on public.error_reports (status, created_at desc);
create index error_reports_path_idx on public.error_reports (path);
create index error_reports_handled_by_idx on public.error_reports (handled_by) where handled_by is not null;

create table public.course_requests (
  id bigint generated always as identity primary key,
  text text not null check (char_length(text) between 1 and 2000),
  tools text[] not null default '{}',
  source text not null,
  status text not null default 'new' check (status in ('new', 'planned', 'done', 'rejected', 'duplicate')),
  admin_note text check (admin_note is null or char_length(admin_note) <= 1000),
  handled_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  handled_at timestamptz
);
create index course_requests_status_created_idx on public.course_requests (status, created_at desc);
create index course_requests_handled_by_idx on public.course_requests (handled_by) where handled_by is not null;

-- 문의. reply_email은 개인정보라 처리 완료 후 90일 뒤 정리한다(정리 작업은 별도).
create table public.contact_messages (
  id bigint generated always as identity primary key,
  category text not null,
  reply_email text check (reply_email is null or char_length(reply_email) <= 254),
  body text not null check (char_length(body) between 5 and 3000),
  status text not null default 'new' check (status in ('new', 'in_progress', 'done', 'spam')),
  admin_note text check (admin_note is null or char_length(admin_note) <= 1000),
  handled_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  handled_at timestamptz
);
create index contact_messages_status_created_idx on public.contact_messages (status, created_at desc);
create index contact_messages_handled_by_idx on public.contact_messages (handled_by) where handled_by is not null;

alter table public.error_reports enable row level security;
alter table public.course_requests enable row level security;
alter table public.contact_messages enable row level security;

revoke all on table public.error_reports from anon, authenticated;
revoke all on table public.course_requests from anon, authenticated;
revoke all on table public.contact_messages from anon, authenticated;

-- 운영자는 읽기만. 쓰기(insert)는 service_role, 상태 변경은 RPC.
grant select on public.error_reports to authenticated;
grant select on public.course_requests to authenticated;
grant select on public.contact_messages to authenticated;

create policy "error_reports_select_staff" on public.error_reports
  for select to authenticated using ((select private.is_staff()));
create policy "course_requests_select_staff" on public.course_requests
  for select to authenticated using ((select private.is_staff()));
create policy "contact_messages_select_staff" on public.contact_messages
  for select to authenticated using ((select private.is_staff()));

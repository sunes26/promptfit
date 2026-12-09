# 관리자 페이지(`/admin`) 설계서

작성일 2026-12-09 · 상태: 결정 반영본(구현 전, 12장 "결정 결과" 참고) · 범위: 1~3순위 기능 전부 (뉴스 큐레이션은 보류)

> 이 문서는 구현 전 설계다. 코드는 아직 바꾸지 않았다. 2장의 "현황 점검"은 실제 저장소(`src/`, `supabase/migrations/`)를 읽고 쓴 것이다.
> 구현 시작 전에 `AGENTS.md` 지침대로 `node_modules/next/dist/docs/`에서 `proxy`, 서버 액션, Cache Components 문서를 먼저 읽는다(이 Next.js는 알려진 버전과 다르다).

## 1. 목표와 비목표

**목표**

- 운영자 1~3명이 신고·문의·제보를 한곳에서 처리하고, 회원·게시판·뉴스·설정을 관리한다.
- 모든 처분은 **누가·언제·무엇을·왜** 했는지 남는다(감사 로그).
- 권한은 UI 숨김이 아니라 **DB(RLS·RPC)에서 강제**한다.

**비목표(이번 범위 밖)**

- 강의(MDX)·프롬프트 라이브러리·용어집의 웹 편집기. 콘텐츠는 저장소 파일이라 배포된 서버에서 쓸 수 없다. 관리자에는 "점검(읽기)"만 둔다(7.9).
- 결제·구독·이메일 대량 발송.
- 다국어, 모바일 전용 UI(데스크톱 우선, 태블릿까지만 깨지지 않게).

## 2. 현황 점검 (설계에 영향을 주는 사실)

| # | 사실 | 근거 | 설계 영향 |
|---|---|---|---|
| F1 | 역할 3단계 `member/moderator/admin`이 이미 있다. `private.is_staff()`(moderator·admin) 함수도 있다. **`is_admin()`은 없다.** | `0001_profiles.sql` | admin 전용 함수 추가 |
| F2 | 사용자가 바꿀 수 있는 `profiles` 열은 `nickname`뿐이다. role은 API로 못 바꾼다. | `0001` grant | 역할 변경은 admin RPC로만 |
| F3 | 글·댓글 `status`는 `visible/hidden/deleted`. 본인은 `visible→deleted`만 가능, **운영자가 숨김 처리할 정책은 없다.** | `0002` RLS | 운영자용 RPC 필요 |
| F4 | `board_reports`는 있고 `reports_update_staff` 정책도 있다. 신고자당 대상 1건(unique). | `0003` | 신고함은 대상별로 묶어서 보여 준다 |
| F5 | **오류 제보·강의 요청은 서버 메모리에만 저장**된다(재시작·인스턴스 교체 시 사라짐). TODO(P3)로 표시돼 있다. | `src/lib/error-report.ts`, `course-request.ts` | **선행 작업**: 테이블 신설 후 저장 함수 교체. 이게 안 되면 수신함은 빈 화면이다 |
| F6 | **문의는 `mailto:` 링크뿐**이다. 서버에 저장되는 문의가 없다. | `src/app/contact/page.tsx` | 문의 수신함은 "문의 폼 신설"이 선행(결정 필요: 12장 Q1) |
| F7 | 학습 진도·퀴즈 결과는 **브라우저 localStorage**(`promptfit:progress:v1`)에 있다. 서버에 없다. | `src/lib/progress/store.ts` | 서버 기준 완주율은 불가. GA4 이벤트(`lesson_complete` 등)를 읽는 방식으로 대체(7.8) |
| F8 | 뉴스는 코드 파일(`src/lib/news/data/2026-12-1w.ts`)로 발행된다. 수집 결과는 로컬 JSON(`scripts/news-pipeline/out/`, git 무시). | `src/lib/news`, 파이프라인 README | 관리자에서 발행하려면 저장소를 DB로 옮겨야 한다(7.7, 결정 Q2) |
| F9 | `src/proxy.ts`의 matcher는 `/board/:path*`만 잡는다. | `src/proxy.ts` | `/admin`용 matcher 추가 |
| F10 | 요청 제한기는 메모리 기반이고 인스턴스마다 따로 센다(P3에서 DB로 이전 예정). | `src/lib/rate-limit.ts` | 관리자 로그인·민감 액션 제한은 DB 기반으로 별도 구현 |
| F11 | `robots.ts`는 `/api/`, `/dev/`만 막고, 현상 고정 테스트(`tests/unit/robots.test.ts`)가 있다. | `src/app/robots.ts` | `/admin/` 추가 시 테스트도 같이 고친다 |
| F12 | `service_role` 키는 환경변수 예시에 "서버 전용으로만"이라고 적혀 있고 아직 쓰는 코드는 없다. `server-only` 패키지는 이미 쓴다. | `.env.example` | `src/lib/admin/service-client.ts` 신설(서버 전용) |
| F13 | IP 원문은 저장하지 않고 해시만 쓴다(오류 제보·강의 요청). | `api/error-reports/route.ts` | 관리자 화면에도 IP·해시를 노출하지 않는다 |
| F14 | GA4는 이벤트 이름 15종을 보내고 개인 식별 키는 자동 제거한다. | `src/lib/analytics.ts` | 통계는 비식별 집계만 |

## 3. 기능 목록과 우선순위

| 단계 | 기능 | 역할 | 선행 조건 |
|---|---|---|---|
| **P0 기반** | 가드·레이아웃·감사 로그·서비스 클라이언트 | 공통 | — |
| **P0 선행** | 오류 제보·강의 요청 DB 저장 전환(F5) | — | 마이그레이션 0006 |
| **1순위** | 신고 처리함 | moderator+ | P0 |
| | 게시판 모더레이션(글·댓글) | moderator+ | P0 |
| | 오류 제보 수신함 | moderator+ | P0 선행 |
| | 강의 요청 수신함 | moderator+ | P0 선행 |
| | 문의 수신함 | moderator+ | 문의 폼(Q1) |
| | 대시보드 홈 | moderator+ | 위 기능들 |
| **2순위** | 회원 관리(검색·제재·역할) | 제재 moderator+ / 역할 admin | P0 |
| | 감사 로그 열람 | admin | P0 |
| | 금칙어·스팸 규칙 | admin | P0 |
| | 뉴스 큐레이션 | admin | 뉴스 저장소 DB화(Q2) |
| **3순위** | 학습 통계 | admin | GA4 Data API(Q3) |
| | 공지·배너·기능 스위치 | admin | `site_settings` |
| | 콘텐츠 점검(읽기 전용) | admin | — |
| | SEO/GEO 현황 | admin | 외부 도구 연동 또는 링크만 |

## 4. 권한 모델

역할은 기존 `profiles.role`을 그대로 쓴다. 새 역할을 만들지 않는다.

| 동작 | member | moderator | admin |
|---|:-:|:-:|:-:|
| `/admin` 접근 | ✕ | ○ | ○ |
| 신고·글·댓글 처리(숨김/복구/삭제) | ✕ | ○ | ○ |
| 오류 제보·강의 요청·문의 상태 변경 | ✕ | ○ | ○ |
| 회원 제재(경고·글쓰기 정지) | ✕ | ○ (최대 30일) | ○ (기간 제한 없음) |
| 회원 영구 정지·계정 비활성화 | ✕ | ✕ | ○ |
| 회원 역할 변경 | ✕ | ✕ | ○ |
| 회원 이메일 원문 보기 | ✕ | ✕ | ○ (열람 시 감사 로그) |
| 금칙어·사이트 설정·배너·기능 스위치 | ✕ | ✕ | ○ |
| 뉴스 후보 열람 | ✕ | ○ | ○ |
| 뉴스 편집·발행 | ✕ | ✕ | ○ |
| 감사 로그 열람 | ✕ | ✕ | ○ |
| 통계 열람 | ✕ | 요약만 | 전체 |

**불변 규칙**

- 자기 자신의 역할은 바꿀 수 없다. 마지막 admin은 강등·정지할 수 없다(RPC가 거부).
- 운영자끼리의 제재: moderator는 다른 moderator·admin을 제재할 수 없다.
- 첫 admin은 SQL로 직접 지정한다(`update public.profiles set role='admin' where id = …`). 앱 안에 "첫 가입자 admin" 같은 자동 승격은 두지 않는다.

## 5. 접근 통제 (4중 방어)

```
요청 ─▶ ① proxy(/admin/:path*): 세션 갱신 + 비운영자는 404 rewrite
      ─▶ ② 페이지/서버 액션: requireStaff() / requireAdmin()  ← 실제 판단 지점
      ─▶ ③ DB: RPC·RLS가 is_staff()/is_admin() 재확인
      ─▶ ④ 감사 로그: RPC 안에서 같은 트랜잭션으로 기록
```

1. **proxy**: 기존 `proxy.ts` matcher에 `/admin/:path*`를 추가. 비로그인·비운영자는 로그인 화면으로 보내지 않고 **존재하지 않는 경로로 rewrite(404)** 해서 `/admin`의 존재를 드러내지 않는다(게시판 404 rewrite와 같은 방식). proxy는 보조일 뿐 보안 경계가 아니다.
2. **`requireStaff()` / `requireAdmin()`** (`src/lib/admin/guard.ts`, `server-only`): 모든 admin 페이지·서버 액션·라우트 핸들러의 첫 줄에서 호출. `auth.getUser()`로 서버에서 검증(쿠키 값 신뢰 금지) 후 `profiles.role` 조회. 레이아웃에서만 검사하지 않는다(레이아웃은 클라이언트 이동 시 다시 실행되지 않을 수 있다).
3. **DB**: 운영자 동작은 `public.admin_*` RPC(security definer, `set search_path = ''`)로만 허용하고, 함수 안에서 `private.is_staff()`/`private.is_admin()`을 다시 확인. `anon`에는 `revoke`. 테이블에 대한 직접 update 권한은 늘리지 않는다.
4. **관리자 MFA**: 이번에는 도입하지 않는다(Q4 결정). 이메일 인증 확인(`is_email_confirmed`)은 필수. 나중에 켤 때는 Supabase TOTP(aal2)를 설정·역할 변경 액션에만 요구하는 방식으로 추가한다.

**service_role 사용 규칙**

- `src/lib/admin/service-client.ts`(`import "server-only"`)에서만 생성. 환경변수 `SUPABASE_SERVICE_ROLE_KEY`(`NEXT_PUBLIC_` 금지).
- `auth.users`가 필요한 작업만 쓴다: 이메일 조회, 로그인 차단(`ban_duration`), 세션 강제 만료. 나머지(게시판·제보 처리)는 **로그인한 운영자 세션 + RPC**로 처리해 RLS가 계속 작동하게 한다.
- 서비스 클라이언트를 쓰는 모든 함수는 `requireAdmin()` 통과 후에만 호출되도록 시그니처에 `AdminContext`를 요구한다.

**검색엔진·크롤러**

- `robots.ts` `DISALLOW`에 `/admin/` 추가 + `tests/unit/robots.test.ts` 갱신(F11).
- `src/app/admin/layout.tsx`에 `metadata.robots = { index: false, follow: false }`, `next.config.ts` headers에 `X-Robots-Tag: noindex, nofollow` 추가.
- `sitemap.ts`·`llms.txt`·`search-index.json`에 포함하지 않는다.

## 6. 데이터 모델

새 마이그레이션 번호는 기존 `0004` 다음부터. **추가만 한다**(기존 데이터를 지우거나 바꾸지 않는다 — 0001의 원칙 유지).

### 6.1 `0005_admin_core.sql`

```sql
-- 관리자 판별
create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
                 where p.id = (select auth.uid()) and p.role = 'admin');
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- 제재 상태 (글쓰기 정지). 로그인 차단은 auth.users 쪽 ban으로 따로 한다.
alter table public.profiles
  add column write_banned_until timestamptz,
  add column ban_reason text;

create function private.is_write_banned() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
                 where p.id = (select auth.uid())
                   and p.write_banned_until is not null
                   and p.write_banned_until > now());
$$;
-- 기존 board_posts_insert_own / board_comments_insert_own 정책의 with check에
-- `and not (select private.is_write_banned())` 를 추가한다 (drop policy + create policy).

-- 제재 이력
create table public.user_sanctions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('warn', 'write_ban', 'unban', 'role_change')),
  reason text not null check (char_length(reason) between 2 and 500),
  until timestamptz,
  actor_id uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

-- 감사 로그 (추가 전용: update/delete 권한 없음)
create table public.admin_audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid not null references public.profiles (id),
  action text not null,                 -- 'post.hide', 'report.resolve', 'user.role_change' ...
  target_type text not null,            -- 'post','comment','report','user','setting','news', ...
  target_id text not null,
  before jsonb,
  after jsonb,
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now()
);
create index admin_audit_logs_created_idx on public.admin_audit_logs (created_at desc);
create index admin_audit_logs_target_idx on public.admin_audit_logs (target_type, target_id);
create index admin_audit_logs_actor_idx on public.admin_audit_logs (actor_id, created_at desc);
alter table public.admin_audit_logs enable row level security;
revoke all on table public.admin_audit_logs from anon, authenticated;
-- 직접 select는 admin만(정책), insert는 RPC(security definer)만. update/delete는 아무도 못 한다.
grant select on public.admin_audit_logs to authenticated;
create policy "audit_select_admin" on public.admin_audit_logs
  for select to authenticated using ((select private.is_admin()));

-- 사이트 설정 (배너·기능 스위치·금칙어 모드 등)
create table public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles (id),
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
revoke all on table public.site_settings from anon, authenticated;
grant select on public.site_settings to anon, authenticated;   -- 공개 설정만 담는다(비밀 금지)
create policy "settings_select_all" on public.site_settings for select to anon, authenticated using (true);
-- 쓰기는 admin_set_setting RPC만.

-- 금칙어
create table public.banned_words (
  id bigint generated always as identity primary key,
  pattern text not null check (char_length(pattern) between 1 and 100),
  mode text not null check (mode in ('block', 'flag')),   -- block: 작성 거부, flag: 신고함에 자동 등록
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (pattern)
);
```

> 주의: `site_settings`는 anon이 읽으므로 **비밀값을 넣지 않는다.** 배너 문구·스위치 같은 공개 값만.
> 금칙어 검사를 글 작성 경로에 붙이는 방법은 기존 "글 쓰기 제한" 트리거(`0002` 하단)를 확장하는 것이 가장 단순하다. 상세는 7.6.

### 6.2 `0006_inboxes.sql` (선행 작업 F5·F6)

```sql
create table public.error_reports (
  id bigint generated always as identity primary key,
  path text not null check (char_length(path) <= 200),
  last_verified date not null,
  category text not null,                        -- error-report-shared의 카테고리 값과 동일
  text text not null check (char_length(text) between 1 and 5000),
  status text not null default 'new' check (status in ('new', 'triaged', 'fixed', 'wontfix', 'duplicate')),
  admin_note text check (admin_note is null or char_length(admin_note) <= 1000),
  handled_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  handled_at timestamptz
);
create index error_reports_status_created_idx on public.error_reports (status, created_at desc);
create index error_reports_path_idx on public.error_reports (path);

create table public.course_requests (
  id bigint generated always as identity primary key,
  text text not null,
  tools text[] not null default '{}',
  source text not null,
  status text not null default 'new' check (status in ('new', 'planned', 'done', 'rejected', 'duplicate')),
  admin_note text check (admin_note is null or char_length(admin_note) <= 1000),
  handled_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  handled_at timestamptz
);

-- 문의 (Q1에서 폼 신설을 선택한 경우에만 적용)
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
```

세 테이블 모두 RLS 켜고 `anon`/`authenticated`의 모든 권한을 회수한다. **저장은 서버 라우트에서만**(현재 `saveErrorReport`/`saveCourseRequest` 자리에서 서비스 클라이언트 insert — 공개 API이므로 `anon` insert 권한을 열지 않는 편이 안전하다). 조회·상태 변경은 `admin_*` RPC.

> 개인정보: 문의의 `reply_email`은 개인정보다. 처리 완료 후 N일(제안: 90일) 뒤 자동 삭제하는 정리 작업을 둔다. `/privacy` 처리방침 문구도 같이 고친다(저장 항목·보관기간). 법적 문구는 `privacy-legal` 검토 대상.

### 6.3 `0007_admin_rpc.sql` — 운영자 RPC 목록

모든 함수: `security definer`, `set search_path = ''`, 첫 줄에서 권한 확인, 변경 후 `admin_audit_logs` insert(같은 트랜잭션), `revoke ... from public, anon`, `grant execute ... to authenticated`.

| RPC | 권한 | 하는 일 |
|---|---|---|
| `admin_set_post_status(post_id, status, reason)` | staff | 글 `visible/hidden/deleted` 변경, 해당 글의 열린 신고 `resolved` 처리, 로그 |
| `admin_set_comment_status(comment_id, status, reason)` | staff | 댓글 동일. `comment_count` 보정은 기존 트리거 사용 여부 확인 후 결정 |
| `admin_set_post_pinned(post_id, pinned)` | staff | 공지 고정 |
| `admin_resolve_report(report_id, resolution, note)` | staff | `resolved`/`dismissed`. 같은 대상의 열린 신고 일괄 처리 옵션 |
| `admin_set_inbox_status(kind, id, status, note)` | staff | 오류 제보·강의 요청·문의 상태 변경 |
| `admin_sanction_user(user_id, kind, until, reason)` | staff(기간 상한) / admin | `write_ban`/`warn`/`unban`. 대상이 staff면 admin만 |
| `admin_set_role(user_id, role, reason)` | admin | 자기 자신·마지막 admin 보호 |
| `admin_set_setting(key, value)` | admin | `site_settings` upsert + 로그 |
| `admin_banned_words_upsert/delete` | admin | 금칙어 |
| `admin_dashboard_counts()` | staff | 대시보드 숫자를 한 번에(7.1) |
| `admin_list_users(query, cursor)` | staff | 닉네임·가입일·제재 상태·글/댓글 수. **이메일 제외** |

이메일 조회와 로그인 차단은 `auth` 스키마라 RPC로 못 한다 → 서비스 클라이언트(서버 액션)에서 처리하고 **서버 액션이 직접 감사 로그 RPC(`admin_log_event`)를 호출**한다. 이때 "작업 성공 후 로그"가 아니라 "로그 → 작업" 순서로 하고 실패하면 로그에 실패 표시(로그 누락이 더 나쁘다).

### 6.4 뉴스 (`0008_news.sql`, Q2에서 DB화를 선택한 경우)

```sql
create table public.news_candidates (      -- 파이프라인 업로드 결과
  id bigint generated always as identity primary key,
  week text not null check (week ~ '^\d{4}-W\d{2}$'),
  payload jsonb not null,                  -- 파이프라인 candidates 항목 그대로
  score integer not null,
  category text not null,
  status text not null default 'candidate' check (status in ('candidate','selected','rejected')),
  created_at timestamptz not null default now()
);
create table public.news_issues (          -- 발행본
  week text primary key check (week ~ '^\d{4}-W\d{2}$'),
  status text not null default 'draft' check (status in ('draft','published')),
  items jsonb not null,                    -- 기존 src/lib/news/schema.ts 형식 그대로
  published_at timestamptz,
  updated_by uuid references public.profiles (id),
  updated_at timestamptz not null default now()
);
```

사이트의 뉴스 읽기 경로(`src/lib/news/index.ts`)는 "DB의 `published` 주차 + 기존 정적 파일 주차" 병합으로 바꾼다. 정적 파일은 과거 호 보관용으로 남긴다.

## 7. 화면별 설계

공통: 왼쪽 사이드바(미처리 건수 뱃지) + 상단 바(현재 사용자·역할·로그아웃) + 본문. 목록은 **서버 페이지네이션(커서)·필터는 URL 쿼리**(공유·뒤로가기 가능). 파괴적 동작(삭제·영구 정지·역할 변경)은 **사유 입력 + 확인 대화상자**. 모든 목록에 빈 상태·오류 상태 화면. 디자인은 기존 토큰(`globals.css`)과 `/dev/ui` 컴포넌트를 재사용한다(새 컬러 팔레트 만들지 않음).

### 7.1 대시보드 `/admin`

- 카드: 미처리 신고 / 새 문의 / 새 오류 제보 / 새 강의 요청(클릭 시 해당 수신함, 필터 `status=new`).
- 최근 24시간: 신규 가입, 신규 글, 신규 댓글.
- 상태: `/api/health` 결과(Supabase 연결), 마지막 뉴스 발행 주차, 열린 제재 수.
- 최근 감사 로그 5건(admin만).
- 구현: `admin_dashboard_counts()` 1회 호출 + 헬스 1회. 각각 `Suspense`로 독립 로딩.

### 7.2 신고 처리함 `/admin/reports`

- 목록 단위는 **신고 1건이 아니라 대상(글/댓글) 1개**. 열: 대상 요약·신고 수·대표 사유·최초/최근 신고 시각·상태.
- 정렬 기본값: 사유 `privacy` 우선 → 신고 수 내림차순 → 오래된 순.
- 상세(오른쪽 패널 또는 `/admin/reports/[targetType]/[id]`): 원문 전체, 작성자 닉네임과 **작성자의 과거 제재·글 수**, 신고자 사유 목록(신고자 닉네임은 기본 가림 — 보복 방지, 필요 시 admin만 열람).
- 동작: ① 숨김 후 해결 ② 삭제 후 해결 ③ 기각 ④ 작성자 제재(7.5로 이동) ⑤ 메모. 처분 시 사유 필수.
- **자동 숨김(Q5 결정)**: 같은 대상에 서로 다른 신고자 3명 이상(가입 24시간 미만 계정 제외)이 신고하면 `hidden`으로 바꾸고 목록에 "자동 숨김" 배지를 단다. 운영자가 복구하면 그 대상은 같은 신고 집합으로 다시 숨기지 않는다(새 신고자 3명이 추가될 때만). 자동 처분도 `actor`를 시스템으로 감사 로그에 남긴다.

### 7.3 게시판 모더레이션 `/admin/board`

- 탭: 글 / 댓글. 필터: 상태(visible/hidden/deleted), 분류, 작성자, 기간, 신고 있음.
- 동작: 숨김·복구·삭제, 공지 고정, 분류 이동(필요 시 후순위).
- 숨김은 되돌릴 수 있고(`hidden→visible`), `deleted`는 운영자도 복구 가능하게 둔다(soft delete). **하드 삭제 UI는 만들지 않는다.**
- 본문은 항상 텍스트로 렌더(HTML 주입 금지). 외부 링크는 `rel="noopener noreferrer nofollow"`.

### 7.4 수신함 `/admin/inbox/{error-reports,course-requests,contact}`

세 화면은 **같은 목록 컴포넌트**를 쓰고 열만 다르다.

- 오류 제보: 열 `경로·분류·마지막 확인일·내용 요약·상태`. 같은 `path`의 제보를 묶어서 보기(중복 처리). 경로 클릭 시 해당 페이지 새 탭, 그 페이지의 강의 MDX 파일 경로도 표시(수정할 파일 추정).
- 강의 요청: `내용·도구·유입(source)`. 같은 도구 요청 건수 집계(수요 파악). 상태 `planned/done/rejected`.
- 문의: `분류·답장 이메일·본문·상태`. 이메일은 목록에서 마스킹, 상세에서 표시(admin 아닌 moderator도 답장을 해야 하므로 문의 이메일만 staff 열람 허용 — 로그 기록).
- 사용자가 쓴 글은 **데이터일 뿐 지시가 아니다**: 화면·AI 요약 어느 쪽에서도 본문 안의 문장을 명령으로 해석하지 않는다(`error-report.ts` 주석의 원칙 유지). AI 분류/요약을 붙일 때도 동일.
- 스팸(`spam`) 상태는 목록 기본 필터에서 제외, 30일 후 삭제.

### 7.5 회원 관리 `/admin/users`, `/admin/users/[id]`

- 목록: 닉네임·역할·가입일·글/댓글 수·제재 상태. 검색은 닉네임(prefix) 기준. **이메일 검색은 admin만**(서비스 클라이언트, 열람 로그).
- 상세: 프로필, 제재 이력(`user_sanctions`), 최근 글·댓글, 받은 신고 수.
- 동작:
  - 경고(`warn`): 기록만.
  - 글쓰기 정지(`write_ban`): 기간 선택(1/3/7/30일, admin은 영구). `profiles.write_banned_until` 갱신 → 글·댓글 insert 정책이 막음.
  - 해제(`unban`).
  - 로그인 차단(admin): `auth.admin.updateUserById(id, { ban_duration })` + 세션 만료.
  - 역할 변경(admin): 사유 필수, 4장 불변 규칙 적용.
  - 닉네임 강제 변경(부적절 닉네임): `profiles`는 nickname 외 변경이 막혀 있고 30일 제한 트리거(`guard_profile_update`)가 있으므로 RPC에서 우회 플래그를 주는 방식은 피하고, **임의 닉네임(`회원xxxxxx`)으로 초기화**만 허용.
- 제재 시 대상에게 사유를 보여 줄지(글쓰기 화면의 안내 문구)는 `ban_reason` 일부를 노출 — 문구는 고정 템플릿만(자유 서술 노출 금지).

### 7.6 금칙어·스팸 규칙 `/admin/settings/words`

- `block`: 글·댓글 작성 시 거부(트리거 또는 서버 액션 검증). `flag`: 작성은 허용하고 신고함에 시스템 신고로 자동 등록.
- 적용 위치 결정: DB 트리거(우회 불가, 성능 영향 작음)로 구현하되, 패턴은 **단순 부분 문자열**만(정규식 허용 시 ReDoS 위험). 대소문자·공백 정규화는 서버에서.
- 신규 가입 후 24시간은 링크 포함 글 거부 같은 **규칙은 `site_settings`의 스위치**로 켜고 끈다.

### 7.7 뉴스 큐레이션 `/admin/news`, `/admin/news/[week]` — **보류(Q2)**

> 현행(코드 파일 발행)을 유지하기로 해서 이번 범위에서 제외한다. 아래는 DB 발행으로 전환할 때 쓸 설계다.

흐름: `pnpm news:collect --upload`(서비스 키로 `news_candidates` 적재, 로컬 JSON 저장은 유지) → 관리자에서 주차 선택 → 카테고리별 후보를 점수순으로 열람 → 선정/반려 → 선정본 편집(제목·요약·이미지·순서) → 초안 저장 → **편성 검사**(`compose.ts`의 `checkComposition` 위반을 경고로 표시) → 발행.

- 후보 카드에 점수 근거(`rationale`)·신호(`signals`)·묶음 출처(`clusterUrls`)·이미지 점검 결과(`imageProbe`)를 그대로 보여 준다.
- 발행 시 `src/lib/news/publish-check.ts` 검증을 서버에서 재실행하고 통과해야 `published`로 바꾼다(클라이언트 검증만 믿지 않음).
- 이미지는 외부 URL 핫링크를 쓰지 않고 현 방식(`images.ts`/저장소 자산)과 같은 규칙을 따른다 — 업로드를 직접 받을 경우 Storage 버킷·용량·형식 제한이 추가로 필요(범위 확대이므로 1차는 **URL 검증 + 허용 도메인**만).
- 발행 취소(`published→draft`)는 가능, 사유 기록.
- 캐시: 발행 후 해당 경로 재검증(`revalidatePath`/`revalidateTag`). Cache Components 환경의 정확한 API는 설치된 Next 문서에서 확인.

### 7.8 학습 통계 `/admin/stats`

- F7 때문에 서버에 학습 진도 데이터가 없다. 선택지는 Q3. 기본안: **GA4 Data API(읽기 전용 서비스 계정)** 로 이벤트 수(`lesson_start`, `lesson_complete`, `quiz_submit`, `diag_result`, `sign_up`, `error_report`)를 서버에서 집계해 표시.
- 지표: 강의별 시작 대비 완료 비율, 퀴즈 제출 수, 진단 완료 수, 가입 추이, 검색어 상위(100자 잘림 규칙 때문에 이미 개인정보 위험이 낮음).
- 개인 단위 데이터는 만들지 않는다. 결과는 5분 캐시.
- GA4 키는 서버 전용 환경변수. 미설정이면 화면에 "미연결" 안내만.

### 7.9 콘텐츠 점검 `/admin/content` (읽기 전용)

- 강의별 `lastVerified`(마지막 확인일) 목록을 오래된 순으로 — AI 도구 UI는 자주 바뀌므로 갱신 우선순위 표.
- 오류 제보가 많이 달린 경로 상위.
- 깨진 링크 점검은 **요청 시 실행하는 서버 액션**(대상 수 제한, 타임아웃·동시성 제한, 사설 IP·내부 주소 차단 — SSRF 방지)으로. 상시 크롤러는 만들지 않는다.
- 편집은 저장소에서(웹 편집 없음). 각 항목에 수정할 파일 경로 표시.

### 7.10 공지·배너·기능 스위치 `/admin/settings`

- `site_settings` 키: `banner`(`{enabled, text, href, tone, until}`), `maintenance_notice`, 필요 시 기능 스위치.
- 기존 환경변수 스위치(`NEXT_PUBLIC_FLAG_*`)는 **빌드 시 고정**이라 관리자에서 바꿀 수 없다. 런타임으로 켜고 끌 기능만 `site_settings`로 옮기고, 그 외는 그대로 둔다(옮길지는 항목별로 결정).
- 배너 문구는 텍스트만(HTML 불가), 링크는 `https:` 또는 사이트 내부 경로만 허용. `until` 지난 배너는 자동 숨김.
- 사이트 레이아웃이 매 요청 설정을 읽으면 정적 페이지 이점이 사라진다 → 짧은 TTL 캐시 + 변경 시 태그 재검증.

### 7.11 감사 로그 `/admin/audit`

- 필터: 행위자·행동·대상·기간. 행 클릭 시 `before/after` diff.
- 읽기 전용, 삭제 UI 없음, CSV 내보내기는 admin만(내보내기 자체도 로그).
- 보관: 최소 1년.

### 7.12 SEO/GEO 현황

이번 범위에서는 **링크 모음 카드**만(서치 콘솔·애널리틱스·사이트 감사 문서 `docs/research/site-audit-2026-12.md`). 자체 수집은 하지 않는다.

## 8. 라우트·코드 구조

```
src/app/admin/
  layout.tsx                  # requireStaff + noindex + 쉘(사이드바)
  page.tsx                    # 7.1
  reports/ page.tsx, [targetType]/[id]/page.tsx
  board/ page.tsx
  inbox/ error-reports/ course-requests/ contact/
  users/ page.tsx, [id]/page.tsx
  news/ page.tsx, [week]/page.tsx
  stats/ page.tsx
  content/ page.tsx
  settings/ page.tsx, words/page.tsx
  audit/ page.tsx
src/lib/admin/
  guard.ts                    # requireStaff/requireAdmin → AdminContext
  service-client.ts           # server-only, service_role
  audit.ts                    # logAdminEvent(ctx, …)
  schemas.ts                  # zod: 모든 액션 입력
  repository/                 # 기존 board repository 패턴(타입·mappers·fake-client) 재사용
  actions/                    # 'use server' 액션: reports, board, inbox, users, news, settings
```

- 서버 액션은 **입력 zod 검증 → 가드 → RPC 호출 → 결과 타입(`{ok} | {ok:false, message}`) 반환**. 기존 `src/lib/board/action-*` 패턴을 따라 오류 메시지는 고정 문구(내부 오류 노출 금지), 예외는 `reportError`로 기록.
- 목록 조회는 서버 컴포넌트에서 직접(클라이언트 상태 라이브러리 추가 없음). 낙관적 UI는 쓰지 않는다(처분은 결과 확인 후 갱신).
- 의존성 추가는 최소화: 표·대화상자는 직접 구현하거나 기존 컴포넌트 재사용. 차트는 1차에서 숫자 카드+표만.
- 파일은 200~400줄 이하로 쪼갠다(프로젝트 규칙).

## 9. 보안·개인정보 체크리스트

- [ ] 모든 admin 페이지·액션 첫 줄에 `requireStaff/Admin`. 누락 방지용으로 `src/app/admin/**`의 `page.tsx`·액션 파일에 가드 호출이 있는지 검사하는 단위 테스트(정적 검사) 추가.
- [ ] 모든 RPC에 `revoke from public, anon`, `search_path = ''`, 함수 내 권한 재검사.
- [ ] `service_role` 키는 `server-only` 모듈에서만, 클라이언트 번들·로그·오류 메시지에 노출 금지. 빌드 산출물 grep으로 검증.
- [ ] CSRF: 서버 액션의 Origin 검사를 신뢰하되 `serverActions.allowedOrigins` 설정 확인, 상태 변경에 GET 사용 금지.
- [ ] 민감 액션(역할 변경·영구 정지·설정 변경·이메일 열람·내보내기)은 **DB 기반 속도 제한**(분당 N회)과 감사 로그.
- [ ] 사용자 입력 렌더 시 이스케이프, 링크 속성, 이미지 URL 허용 도메인.
- [ ] 이메일·IP 등 개인정보 최소 노출: 기본 마스킹, 열람은 로그. IP·해시는 화면에 없음(F13).
- [ ] 문의·제보 보관기간과 처리방침 문구 일치(6.2).
- [ ] 오류 메시지·`reportError` 컨텍스트에 본문 전체·이메일을 싣지 않는다.
- [ ] admin MFA는 보류(Q4). 대신 강한 비밀번호와 로그인 알림 확인.
- [ ] 로그인 실패·권한 거부(404 rewrite) 횟수 모니터링(이상 징후 탐지는 후순위).

## 10. 테스트 계획 (프로젝트 기준 80%+)

| 층 | 대상 | 방법 |
|---|---|---|
| 단위 | zod 스키마, 권한 판정(`guard`), 상태 전이 규칙, 제재 기간 상한, 마지막 admin 보호 | vitest, 기존 `fake-supabase.testing.ts` 패턴 |
| 통합(DB) | RLS·RPC: member가 RPC 호출 시 거부, moderator가 역할 변경 시 거부, 자기 강등 거부, 감사 로그가 항상 같이 기록, 제재 중 글 insert 거부 | Supabase 로컬(`supabase/config.toml`) + SQL 테스트 또는 vitest에서 역할별 클라이언트 |
| 정적 | admin 페이지·액션에 가드 호출 존재 | vitest로 파일 검사 |
| E2E | 비로그인·member → 404, moderator 신고 처리 흐름, admin 역할 변경 흐름 | Playwright(`playwright.config.ts` 기존) |
| 회귀 | `robots` 테스트 갱신, `/board` proxy 동작 불변 | 기존 `proxy.test.ts` 확장 |

TDD 순서: 권한·RPC 테스트(RED) → RPC 구현 → 액션 → 화면.

## 11. 단계별 구현 계획

각 단계는 독립 PR로 나눈다(작게, 리뷰 가능하게). 크기: S(반나절 이내)·M(1~2일)·L(3일+) — 대략 추정.

| 단계 | 내용 | 크기 | 비고 |
|---|---|:-:|---|
| **A. 기반** | `0005`, 가드, 서비스 클라이언트, 감사 로그, 쉘 레이아웃, proxy matcher, robots·noindex, 가드 정적 테스트 | M | 모든 단계의 선행 |
| **B. 저장 전환** | `0006`, `saveErrorReport`/`saveCourseRequest` DB insert로 교체, 기존 API 응답·한도 유지 | S | F5. 빠를수록 데이터 유실이 줄어든다 |
| **C. 신고·모더레이션** | `0007` 중 신고/글/댓글 RPC, 7.2·7.3 | M | |
| **D. 수신함** | 7.4(오류 제보·강의 요청), 문의는 폼 포함 시 L | M~L | Q1 |
| **E. 대시보드** | `admin_dashboard_counts`, 7.1 | S | |
| **F. 회원 관리** | 제재·역할 RPC, 7.5, write_ban 정책 적용(기존 insert 정책 교체) | M | 기존 정책 변경이라 회귀 테스트 필수 |
| **G. 감사·금칙어·설정** | 7.6, 7.10, 7.11 | M | |
| ~~H. 뉴스 큐레이션~~ | **보류(Q2: 현행 유지)** | — | 나중에 DB 발행으로 전환할 때 착수 |
| **I. 통계·콘텐츠 점검** | 7.8, 7.9 | M | Q3 |

권장 순서: **A → B → C → D → E**(1순위 완료) → F → G → H → I.
혼자 운영하는 현재 규모에서는 A~E만으로 운영이 가능하다.

## 12. 결정이 필요한 항목

| # | 질문 | 선택지 | 권장 |
|---|---|---|---|
| Q1 | 문의를 어떻게 받을까? | (a) 지금처럼 `mailto` 유지, 수신함 제외 (b) 사이트 내 문의 폼 + DB 저장(스팸 방어·보관기간 필요) | (b). 단 처리방침 개정 포함. 당장 어렵다면 (a)로 두고 문의 수신함은 보류 |
| Q2 | 뉴스 발행 저장소 | (a) 현행 유지(코드 파일, 관리자는 후보 열람만) (b) DB 발행 + 정적 과거호 병합 | (b)지만 가장 큰 작업(L). 주 1회 발행이면 (a)로 시작해도 무방 |
| Q3 | 학습 통계 출처 | (a) GA4 Data API (b) 서버에 `learning_events` 익명 이벤트 테이블 신설 (c) 보류 | (a). 서버 개인 진도 저장은 개인정보 범위가 커져 지금은 비추천 |
| Q4 | admin 2단계 인증 필수? | (a) 필수(aal2) (b) 권고만 | (a) |
| Q5 | 신고 N건 자동 숨김? | (a) 없음 (b) 3건 이상 자동 숨김 후 검토 | (b) 단 악용(집단 신고) 방지를 위해 신규 가입 24시간 미만 신고자는 가중치 제외 |
| Q6 | 운영자 인원 | 1명 / 2~3명 | 2명 이상이면 moderator 역할과 감사 로그의 가치가 커진다 |
| Q7 | 운영 환경의 Supabase에 service_role 키를 쓸 수 있는가 | Vercel 환경변수에 서버 전용 등록 | 등록하되 Preview 환경에는 넣지 않는다(운영/프리뷰 키 분리) |

### 결정 결과 (2026-12-09)

| # | 결정 | 설계 반영 |
|---|---|---|
| Q1 | (b) 사이트 내 문의 폼 + DB 저장 | 6.2 `contact_messages` 적용, 문의 폼 페이지 신설(허니팟·속도 제한은 오류 제보 API 방식 재사용), `/contact`의 mailto는 보조로 유지, `/privacy` 개정 필요 |
| Q2 | 현행 유지(뉴스는 코드 파일 발행) | **7.7 뉴스 큐레이션과 6.4 `0008`, 단계 H는 보류.** 관리자 뉴스 메뉴는 만들지 않는다. 파이프라인은 지금처럼 CLI·로컬 JSON. 나중에 DB 발행으로 바꿀 때 6.4·7.7을 그대로 쓴다 |
| Q3 | GA4 Data API | 7.8 그대로. 서비스 계정(읽기 전용) 키는 서버 전용 환경변수. 단계 I에서 GA4 속성 ID·서비스 계정 준비 필요 |
| Q4 | 2단계 인증 없음 | 5장 4번 항목은 "이메일 인증 확인만 필수"로 축소. 대신 admin 계정 비밀번호 강도·로그인 알림을 운영 수칙으로 둔다. 서비스 규모가 커지면 재검토 |
| Q5 | 신고 3건 이상 자동 숨김 후 검토 | 7.2에 반영: 서로 다른 신고자 3명 이상이면 `admin_*` 보조 트리거가 글/댓글을 `hidden`으로 바꾸고 신고함에 "자동 숨김" 표시. 가입 24시간 미만 신고자는 집계 제외. 운영자가 복구하면 같은 신고로는 재숨김하지 않는다 |
| Q6 | 운영자 1명(본인) | moderator 역할은 스키마·권한표에 남기되 UI 분기는 최소화. "운영자끼리 제재 금지"류 규칙은 구현하되 우선순위 낮음. **감사 로그는 1인이어도 유지**(실수 복기·사고 대응용) |
| Q7 | service_role 키를 Vercel 서버 전용 환경변수로 등록, Preview 환경에는 넣지 않음 | 5장 service_role 규칙 그대로. 로컬 개발은 `.env.local`(git 제외) |

**확정된 구현 순서**: A 기반 → B 저장 전환 → C 신고·모더레이션 → D 수신함(오류 제보·강의 요청·문의 폼) → E 대시보드 → F 회원 관리 → G 감사·금칙어·설정 → I 통계·콘텐츠 점검. H(뉴스)는 보류.

## 13. 위험과 완화

| 위험 | 완화 |
|---|---|
| 기존 글쓰기 정책(`insert_own`) 교체 중 실수로 글쓰기가 막힘 | 정책 교체 마이그레이션은 단독 PR, 교체 전후 RLS 통합 테스트, 롤백 SQL 동봉 |
| 가드 누락으로 admin 화면 노출 | 4중 방어 + 정적 테스트 + E2E(member→404) |
| 서비스 키 유출 | `server-only`, 번들 grep 검사, Preview 키 분리, 키 회전 절차 문서화 |
| 오류 제보·강의 요청 유실(현재 진행형) | 단계 B를 가장 먼저(A 직후) |
| 감사 로그 누락 | 처분은 RPC로만(동작+로그 한 트랜잭션), 서비스 클라이언트 작업은 로그 선기록 |
| 범위 팽창(뉴스·통계) | 1순위(A~E)와 분리 배포, H·I는 Q2·Q3 결정 후 착수 |
| 사용자 글 내 악성 지시문(AI 요약 연동 시) | 본문은 데이터로만 취급(7.4 원칙) |

## 14. 완료 기준 (1순위)

- member·비로그인이 `/admin/**`와 admin RPC에 접근하면 404/거부된다(E2E·DB 테스트).
- moderator가 신고 1건을 열어 글을 숨기고 해결 처리하면 `board_posts.status='hidden'`, 신고 `resolved`, 감사 로그 1건이 같은 시점에 남는다.
- 오류 제보·강의 요청이 서버 재시작 후에도 남고 수신함에서 상태를 바꿀 수 있다.
- `pnpm check`(lint·typecheck·test) 통과, 신규 코드 커버리지 80% 이상.
- `/admin/`이 robots·sitemap·검색 색인에서 제외돼 있다.

---

## 구현 메모 (A~D 단계)

- 마이그레이션 번호: 설계서의 0005~0007은 실제로 `0012_admin_core.sql`, `0013_inboxes.sql`, `0014_admin_moderation.sql`로 만들었다(0005~0011은 프로필·게시판 작업이 먼저 사용. 원격에 적용된 0010·0011보다 뒤에 오도록 0012~0014로 둠).
- 0014는 `board_reports`의 운영자 직접 조회·수정 정책(0003)을 걷어 신고자 신원 노출·감사 로그 우회를 막는다.
- 미구현: 문의 90일 보관 삭제 작업, 개인정보처리방침 개정(reply_email 보관), 같은 경로/도구 묶어 보기.

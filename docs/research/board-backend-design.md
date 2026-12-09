# 게시판 백엔드 설계안 (Supabase)

작성일 2026-12-09 · 상태 **설계만 끝남, DB에는 아무것도 적용하지 않음**

## 1. 연결 상태 (직접 확인한 것)

| 항목 | 결과 |
| --- | --- |
| 프로젝트 | `promptfit` (`rzboozmzultnpyhtilmk`), 서울 리전, `ACTIVE_HEALTHY`, Postgres 17 |
| `.env.local` | `NEXT_PUBLIC_SUPABASE_URL`이 프로젝트 주소와 일치, publishable 키 설정됨(길이·접두사가 대시보드 키와 같음) |
| 라이브 호출 | `/auth/v1/health` 200. `/rest/v1/` 401은 키 없이 루트를 부를 때의 정상 응답 |
| 코드 | `src/lib/supabase/{env,client,server,health}.ts`, 로그인·가입·OAuth 콜백이 이미 있음(커밋 `803f107`) |
| DB | `public` 테이블 0개, 마이그레이션 0개, 보안 어드바이저 경고 0건 |

결론: 연결은 이미 끝나 있다. 모자란 건 **스키마·권한(RLS)·게시판 코드의 DB 연결**이다.
`supabase/migrations/`는 비어 있고 CLI 설정(`config.toml`)만 있다.

## 2. 지금 화면과 DB의 대응

`src/lib/board/schema.ts`의 글·댓글 모양을 그대로 테이블로 옮긴다. 화면 코드는 시드 대신 DB에서 읽도록만 바꾸면 되게 한다.

- 닉네임은 가입 때 `user_metadata.nickname`에만 있다 → `profiles` 테이블을 만들어 복사한다(글·댓글에 노출하는 건 이 값).
- 시드의 `author`는 문자열이다 → DB에서는 `author_id`(uuid)로 바꾸고 화면에는 `profiles.nickname`을 조인해 보여 준다.
- 시드의 `likes`, `views`, `commentCount`는 집계값이다 → 컬럼으로 두고 트리거·함수로 갱신한다.

## 3. 테이블

모두 `public`, 모두 RLS 켠다. 시간은 `timestamptz`(화면에서 KST로 표기).

### profiles
| 컬럼 | 타입 | 비고 |
| --- | --- | --- |
| id | uuid PK | `auth.users.id` 참조, 삭제 시 cascade |
| nickname | text | 2~12자(`src/lib/auth/rules.ts`와 같은 규칙), 유일, `citext` 비교 |
| nickname_changed_at | timestamptz null | 마지막 닉네임 변경 시각. 변경은 **30일에 1회**(트리거로 강제, 가입 때 정한 닉네임은 횟수에 안 셈) |
| role | text | `member`(기본) / `moderator` / `admin` |
| created_at | timestamptz | |

가입 시 `auth.users` 트리거로 자동 생성(닉네임은 metadata에서 복사, 비었으면 임의 닉네임).
`role`은 사용자가 바꿀 수 없다(5절).

### board_posts
| 컬럼 | 타입 | 비고 |
| --- | --- | --- |
| id | bigint identity PK | 주소 `/board/123`이 지금도 숫자 |
| author_id | uuid | `profiles.id`, 공지는 운영자 |
| category | text | `question/prompt/tips/showcase/chat/notice` check 제약 |
| title | text | 2~80자(작성 폼 규칙. 공지·시드는 120까지) |
| body | text | 10~5000자, 줄바꿈으로 문단 구분 |
| prompt_block | text null | 프롬프트 블록 |
| pinned | boolean | 공지 고정 |
| views / likes_count / comment_count | int | 집계값, 클라이언트가 직접 못 씀 |
| status | text | `visible`(기본) / `hidden`(신고·운영 숨김) / `deleted`(글쓴이 삭제) |
| created_at / updated_at | timestamptz | |

인덱스: `(category, created_at desc)`, `(created_at desc)`, 인기순용 `(likes_count desc, created_at desc)`, 부분 인덱스 `where status='visible'`.

### board_comments
id bigint PK · post_id → board_posts(cascade) · author_id · parent_id(대댓글, **한 단계만**) · body(1~2000자) · likes_count · status · created_at.
인덱스 `(post_id, created_at)`. 대댓글의 부모는 같은 글의 최상위 댓글이어야 한다(트리거로 검사).

### board_post_likes / board_comment_likes
`(user_id, post_id)` 복합 PK → **한 사람이 한 번만** 추천. 삭제 = 추천 취소.

### board_scraps
`(user_id, post_id)` 복합 PK. 내 스크랩 목록용.

### board_reports
id · reporter_id · target_type(`post`/`comment`) · target_id · reason(고정 목록) · detail(0~300자) · status(`open`/`resolved`/`dismissed`) · created_at.
같은 사람이 같은 대상에 중복 신고 불가(유일 제약). 신고만으로는 숨기지 않는다(악용 방지). 운영자가 판단해 `status`를 바꾼다.

## 4. 기능별 동작

| 기능 | 방식 |
| --- | --- |
| 목록·상세 읽기 | 누구나. 서버 컴포넌트에서 publishable 키로 `status='visible'`만 조회 |
| 글·댓글 쓰기 | 로그인 필요. 서버 액션에서 zod 검증(기존 `write-schema.ts` 재사용) 후 insert. `author_id`는 서버가 세션에서 채운다 |
| 수정·삭제 | 본인만. 삭제는 `status='deleted'`로 표시하고 화면엔 '삭제된 글'로 보여 댓글 흐름이 끊기지 않게 한다 |
| 추천·스크랩 | 로그인 필요. 좋아요 테이블에 insert/delete, 개수는 트리거가 갱신 |
| 조회수 | RPC `increment_post_views(post_id)`(security definer). 같은 사람 새로고침 폭주는 쿠키로 하루 1회만 호출. 정확한 중복 제거는 하지 않는다(통계가 아니라 대략치) |
| 검색 | 1차는 `pg_trgm` 인덱스로 제목·본문 부분 검색. 한국어 형태소 검색이 필요해지면 `pgroonga`(이 프로젝트에 설치 가능) 검토 |
| 신고 | 로그인 필요. 신고 insert만 가능, 조회는 운영자만 |
| 이전글/다음글·관련글·인기글 | 쿼리로 계산(지금 `src/lib/board/query.ts` 로직과 같은 기준) |

## 5. 권한(RLS) 원칙

- 기본은 **전부 거부**. 정책으로 필요한 것만 연다.
- `anon`: `board_posts`, `board_comments`, `profiles(id, nickname)`의 **visible 행 읽기만**.
- `authenticated`: 본인 `author_id`로만 글·댓글 insert, 본인 글·댓글만 update/delete. `status`, `solved`, `pinned`, 집계 컬럼, `role`은 **일반 사용자가 바꿀 수 없게** 컬럼 권한 또는 트리거로 막는다.
- 공지(`category='notice'`)와 `pinned`는 `moderator`/`admin`만.
- 운영 기능은 서비스 키가 아니라 `profiles.role` 검사로 처리한다. **service_role 키는 서버 전용 환경 변수**이고 브라우저·`NEXT_PUBLIC_`에 두지 않는다. 가능하면 아예 쓰지 않는다.
- 새 테이블은 만든 직후 `get_advisors`(security)를 돌려 RLS 빠진 곳이 없는지 확인한다.
- 이용약관·개인정보처리방침에 게시판 항목(작성물 저장, 신고 처리, 보관 기간)을 맞춰 넣어야 한다 → 구현 때 `privacy-legal`/`commercial-legal` 확인.

## 6. 스팸·남용 방지 (최소선)

- 글 5분에 3건, 댓글 1분에 5건까지(DB 함수에서 `created_at`으로 세어 거부). 새 계정은 가입 직후 N분 글쓰기 제한 검토.
- 본문의 링크 개수 제한(예: 3개), 같은 본문 반복 거부.
- 이메일 인증을 마친 계정만 쓰기 허용(Supabase 이메일 확인 설정이 켜져 있는지 구현 때 확인).
- 이미지 첨부는 **이번 범위에서 뺀다**. Storage 버킷·용량·유해물 검사가 따로 필요해서 2단계.

## 7. 확정된 결정 (2026-12-09)

1. **'해결' 칩 기능은 없앤다.** `solved` 컬럼, 목록의 '해결' 칩, 스키마·시드의 `solved`, '답변을 기다리는 질문' 외의 해결 관련 로직을 모두 제거한다(Figma도 지움).
2. **닉네임은 30일에 1회만 변경.** 이전 글의 표시는 조인이라 자동으로 바뀐다.
3. **읽기는 전부 공개, 쓰기·추천·스크랩·신고는 로그인.**
4. **기존 `/community` 푸터 열**(`COMMUNITY` 플래그 뒤)은 `/board`와 겹치므로 지우고 `/board`로 통합한다.
5. **시드 46건은 운영 DB에 넣지 않는다.** 개발·테스트용 `supabase/seed.sql`과 테스트 픽스처로만 둔다. 가짜 글이 실서비스에 보이면 안 된다.

## 8. 구현 순서 (제안)

1. 마이그레이션 `0001_profiles.sql`: `profiles` + 가입 트리거 + RLS. 기존 가입자 backfill.
2. `0002_board_core.sql`: `board_posts`, `board_comments` + 인덱스 + RLS + 집계 트리거.
3. `0003_board_engagement.sql`: 추천·스크랩·신고 + 조회수 RPC.
4. 타입 생성(`generate_typescript_types`) → `src/lib/board/repository.ts`(Repository 패턴: 시드 어댑터와 Supabase 어댑터가 같은 인터페이스).
5. 읽기 화면을 Supabase로 전환(시드는 테스트에서만 사용). 쓰기 서버 액션, 로그인 가드(`/board/write` 접근 시 `/login?next=`).
6. 추천·스크랩·신고 UI 연결, 댓글 추천 버튼 추가.
7. 보안 점검: `get_advisors` security/performance, RLS 정책 테스트(익명·타인·본인·운영자 4종), 속도 제한 테스트.
8. Playwright로 글쓰기→댓글→추천 핵심 흐름 E2E.

각 단계는 로컬 `supabase db reset`이나 **브랜치 DB**(`create_branch`)에서 먼저 검증하고, 운영 프로젝트에는 마이그레이션 파일로만 적용한다.

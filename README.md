# 프롬핏 (Promptfit)

> ChatGPT·Claude·Gemini 사용법을 처음부터 차근차근 배우는 무료 한국어 AI 학습 사이트

초급·중급·고급 코스, 도구별 가이드, 바로 쓰는 프롬프트 템플릿을 제공합니다. 광고 수익으로만 운영하고, 사이트 서버에서는 AI를 호출하지 않습니다.

## 기술 스택

| 영역 | 선택 |
| --- | --- |
| 프레임워크 | Next.js 16.4 (App Router, Cache Components, Turbopack) · React 19.3 · TypeScript |
| 스타일 | Tailwind CSS v4 — 디자인 토큰은 Figma 변수와 1:1 (`src/app/globals.css`) |
| 글꼴 | Pretendard Variable(본문, npm `pretendard` 글자 조각 CSS), Nanum Pen Script(빨간펜 표시, `next/font`) — 모두 자체 호스팅 |
| 콘텐츠 | 저장소의 MDX (`content/`) + zod 형식 검사 |
| 테스트 | Vitest(단위) · Playwright(E2E) |
| 예정 | Supabase(DB·로그인, P3), Vercel(배포) |

## 시작하기

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

| 명령 | 하는 일 |
| --- | --- |
| `pnpm dev` | 개발 서버 |
| `pnpm build` / `pnpm start` | 운영 빌드 / 실행 |
| `pnpm check` | lint + 타입 검사 + 단위 테스트 |
| `pnpm content:validate` | 콘텐츠 원고 형식 검사 |
| `pnpm test:e2e` | E2E 테스트(운영 빌드 대상) |

환경 변수는 `.env.example`을 복사해 `.env.local`로 쓰면 됩니다. 기능 스위치(`NEXT_PUBLIC_FLAG_*`)는 기본으로 모두 꺼져 있습니다.

## 폴더 구조

```
content/            MDX 원고 (코스·가이드·템플릿) — 작성 규격: content/README.md
docs/               architecture.md(개발 규칙), next16-notes.md(Next 16 주의점)
src/app/            라우트
src/components/     ui · layout · content · learn · guide
src/lib/            content(로더·스키마), analytics, flags, monitoring, site
tests/              unit · e2e · fixtures
```

## 개발 진행 상황

| Phase | 내용 | 상태 |
| --- | --- | --- |
| P0 | 저장소·Next.js 뼈대 (Vercel·Supabase·메일·OAuth·GA4 계정은 나중에) | 일부 완료 |
| **P1** | 개발 기반 + 디자인 시스템 | ✅ 완료 |
| **P2** | 콘텐츠 구조·페이지·SEO·GEO | ✅ 완료 |
| P3 | 회원·인증 | 보류 (카카오·구글 로그인 준비 후) |
| **P4** | 학습 기능 (진도는 지금 브라우저 저장, P3에서 Supabase로 교체) | ✅ 완료 |
| **P5** | 가이드·템플릿·검색 | ✅ 완료 |

### P1 개발 기반 + 디자인 시스템 — 완료

- **디자인 토큰**: Figma 변수·텍스트 스타일을 Tailwind 테마로 옮김(색 30개, 글자 크기 13단계, 모서리 6/8/14, 그림자 2개). 3색 펜 표현은 `.hl`(형광펜) · `.pen`(빨간펜) · `.pen-underline` 클래스.
- **공통 컴포넌트** (`src/components`)
  - 레이아웃: Header(현재 메뉴 표시, 모바일 메뉴, Ctrl/⌘K 검색), Footer, MobileBottomBar, Container, SkipLink
  - 기본: Button(primary/secondary/ghost · 44/52px), ToolTag, LevelTag(초급·중급·고급), Chip, Card, Badge, Breadcrumb(+구조화 데이터), EmptyState, ProgressBar, Pagination, ViewToggle, SearchField
  - 입력: Field(라벨·도움말·오류), Input, Textarea, Select, Checkbox
  - 오버레이: Modal, Drawer, BottomSheet — 포커스 가두기, ESC 닫기, 포커스 복귀, 배경 스크롤 잠금
  - 콘텐츠: PromptBlock(복사·도구에서 열기), CopyButton, Callout, Figure, AdSlot(프롬프트·퀴즈 안에서는 표시 안 됨), Toast
  - 학습·가이드(모양만, 동작은 P4·P5): LessonTabs, QuizOption, RoadmapStep, CourseRequestForm, TocList
- **기반**: 기능 스위치(`lib/flags.ts`), GA4 래퍼(`lib/analytics.ts`, 개인정보 파라미터 자동 제거, Consent Mode), 오류 보고(`lib/monitoring.ts`), CI(GitHub Actions: lint·typecheck·test·build), 보안 헤더
- **법적 페이지 초안**: `/privacy`, `/terms` (v1 · 2026-10-25)
- **미리보기**: `/dev/ui` (개발 환경에서만)
- **접근성**: 터치 영역 44px 이상, 전역 초점 링, 라벨·aria, 키보드 조작(탭·라디오 그룹 화살표 이동)

### P2 콘텐츠 구조·페이지·SEO·GEO — 완료

- **콘텐츠 규격을 코드로**: 강의·가이드·템플릿·코스별 zod 스키마(`src/lib/content/schema.ts`), 운영 빌드는 `approved` 글만, 강의 본문 구획(`<Concept>` → `<Example>` → `<Practice>`)·이미지 alt·MDX 문법 검사(`pnpm content:validate`)
- **퀴즈 정답 보호**: 정답·해설은 `server-only` 모듈에서만 읽음. 빌드 결과물 780개 파일에서 정답 문자열 0건 확인
- **페이지** (모두 정적 생성)
  - `/` 홈 · `/courses` 코스 카드 · `/courses/[course]` 코스 상세(세로 로드맵, 수료하면 할 수 있는 것)
  - `/courses/[course]/[lesson]` 강의(탭 4개, 모든 탭 내용이 HTML에 들어 있음) · `/…/all` 한 페이지로 보기
  - `/guides` · `/guides/[tool]` · `/guides/[tool]/[slug]` 가이드(이런 분께 상자, 목차)
  - `/prompts` · `/prompts/[slug]` 템플릿 · `/search` 검색 · 404
- **SEO**: 페이지마다 제목·설명·canonical·OG, 구조화 데이터(WebSite, Organization, Course, Article, BreadcrumbList), `sitemap.xml`(canonical URL만), `robots.txt`, 기본 OG 이미지, 준비 중 코스·검색은 noindex
- **GEO(AI 검색 최적화)**: `/llms.txt`(사이트·콘텐츠 요약), robots.txt에서 AI 크롤러(GPTBot, ClaudeBot, PerplexityBot 등) 허용, 페이지 상단 요약문과 `마지막 확인` 날짜
- **검색**: 빌드 때 만든 `/search-index.json`(gzip 7KB) + MiniSearch + 한글 2-gram(조사 처리)
- **성능 최적화**
  - 한글 글꼴 미리 받기(preload)를 꺼서 페이지 무게 3MB → 0.5~0.7MB, LCP 22초 → 2~6초(모바일 측정)
  - Figma Medium(500)은 SemiBold(600)로 그려 글꼴 파일 25% 절약
  - 글꼴 교체 때 줄바꿈이 달라져 생기던 화면 밀림(CLS 0.15)을 레이아웃으로 막음 → 전 페이지 0.05 이하
  - Lighthouse(모바일): 접근성·권장사항·SEO 100점, 성능 67~98점
- **문서**: [라우트 맵](docs/route-map.md)
- 측정 도구: `scripts/lighthouse.sh`, 스크린샷 `scripts/shot.mjs`

### P4 학습 기능 — 완료

- **진도 저장**(`src/lib/progress`): 지금은 브라우저(localStorage)에 저장하고, 저장 부분만 바꾸면 P3에서 Supabase로 옮길 수 있게 API를 분리. 본 탭·퀴즈 결과·강의 완료·이어서 듣기 위치·배지·알림 신청·북마크를 기록하고, 다른 탭과 동기화, 깨진 데이터는 자동 복구
- **잠금 정책 = 소프트 락**: 모든 강의는 누구나 읽고 검색에 노출. 로드맵의 잠금은 "이전 강의를 먼저 완료하세요" 안내로만 표시
- **강의**: 본 탭에 체크, `#quiz` 같은 주소로 원하는 탭 바로 열기
- **퀴즈**: 보기 선택 → 서버 채점(`POST /api/quiz/grade`, 입력 검사·요청 제한) → 정답·오답·해설 → 틀린 문제만 다시 풀기 → 모두 맞히면 강의 완료. 정답은 채점 뒤에만 서버가 알려 줌
- **완료 흐름**: 강의 완료 창(점수, 코스 진도, 다음 강 듣기), 코스 수료 화면 `/courses/[course]/complete`과 수료 배지(한 번만 지급)
- **진도 표시**: 학습 코스의 이어서 듣기 띠·코스 카드 진도 점, 코스 상세 로드맵 상태(완료·지금·다음)와 진행 상황 상자, 강의 왼쪽 목록 체크 — 화면 밀림 없음(CLS 0.02 이하)
- **마이페이지** `/me`: 이어서 듣기, 코스별 진도, 완료한 강의, 배지, 북마크, 기록 지우기(검색 노출 안 함)
- **강의 요청** `POST /api/course-requests`: 입력 검사, 스팸 방지(숨은 입력칸, 링크 거부, 요청 횟수 제한), IP 원문 저장 안 함. 저장은 P3에서 DB로 교체
- **GA4**: `quiz_submit`, `lesson_complete` (개인정보 없음)
- **테스트**: 단위 155개, E2E(`tests/e2e/learning.spec.ts`) PC·모바일 6/6 — 강의 → 오답 → 해설 → 다시 풀기 → 완료 → 다음 강, 진도 반영, 요청 폼
- **최적화**: 화면 쪽 코드에서 zod를 빼고 작은 검사 함수로 바꿔 모든 페이지의 자바스크립트 크기를 줄임. Lighthouse 접근성·권장사항·SEO 100점 유지

### P5 가이드·템플릿·검색 — 완료

- **가이드 상세**: 오른쪽 목차가 읽는 머리글과 읽은 정도(표시만, 저장 안 함)를 따라가고, 목차 아래 광고는 따라오지 않음. 모바일은 머리줄 아래 목차 막대(목차 · 지금 머리글 · %) → 목차 시트(배경 스크롤 잠금)
- **정보 오류 제보**: "정보가 틀렸어요" → 제보 창(무엇이 달라졌는지 4가지, 설명 500자) → `POST /api/error-reports`(입력 검사, 숨은 입력칸, 1시간 5회 제한, IP 원문 저장 안 함, 링크 2개까지). 저장은 P3에서 Supabase `error_reports`로 교체. 창 코드는 처음 누를 때 내려받음
- **프롬프트 템플릿**: 카드/목록 보기(저장된 보기는 첫 화면부터 적용, 화면 밀림 없음), 도구·분류 필터(데스크톱 사이드바, 모바일 시트), `?p=slug` 서랍(정식 주소는 `/prompts/[slug]`, canonical 유지), 빈칸 입력 → 실시간 미리보기 → 복사(빈칸은 `[라벨]`로 남음). 입력값은 주소·분석에 보내지 않음. 서랍·필터 시트는 열 때 내려받음
- **북마크**: 강의·가이드·템플릿 저장 버튼, 마이페이지 북마크 목록(해제)
- **검색**: 검색어 강조, 동의어(지피티·클로드·제미나이 등), 오타 도움말("혹시 '회의록'을 찾으셨나요?", 결과가 있어도 오타면 표시), 결과 0개 화면, 키보드 이동. 질의 20여 개가 상위 3위 안에 드는지 단위 테스트
- **GA4**: `search`(결과 수만), `error_report`(분류), `prompt_copy`(도구·템플릿 id)
- **테스트**: 단위 259개, E2E PC·모바일 14/14 (`tests/e2e/guides-prompts.spec.ts` + `learning.spec.ts`)
- **측정**: CLS 0.05 이하(412·1440px), Lighthouse 접근성·권장사항 100, SEO 100(검색은 의도한 noindex라 제외)

## 문서

- [개발 규칙](docs/architecture.md)
- [Next.js 16 주의점](docs/next16-notes.md)
- [콘텐츠 작성 규격](content/README.md)

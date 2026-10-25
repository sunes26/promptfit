# 프롬핏 (Promptfit)

> ChatGPT·Claude·Gemini 사용법을 처음부터 차근차근 배우는 무료 한국어 AI 학습 사이트

초급·중급·고급 코스, 도구별 가이드, 바로 쓰는 프롬프트 템플릿을 제공합니다. 광고 수익으로만 운영하고, 사이트 서버에서는 AI를 호출하지 않습니다.

## 기술 스택

| 영역 | 선택 |
| --- | --- |
| 프레임워크 | Next.js 16.4 (App Router, Cache Components, Turbopack) · React 19.3 · TypeScript |
| 스타일 | Tailwind CSS v4 — 디자인 토큰은 Figma 변수와 1:1 (`src/app/globals.css`) |
| 글꼴 | IBM Plex Sans KR(본문), Nanum Pen Script(빨간펜 표시) — `next/font`로 자체 호스팅 |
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
| P2 | 콘텐츠 구조·페이지 뼈대·SEO | 진행 예정 |
| P3 | 회원·인증 | 보류 (카카오·구글 로그인 준비 후) |
| P4 | 학습 기능 | 진행 예정 |
| P5 | 가이드·템플릿·검색 | 진행 예정 |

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

## 문서

- [개발 규칙](docs/architecture.md)
- [Next.js 16 주의점](docs/next16-notes.md)
- [콘텐츠 작성 규격](content/README.md)

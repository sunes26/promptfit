# 프롬핏 코드 구조와 규칙

이 문서는 사람과 AI 에이전트가 함께 지키는 개발 규칙이다. Next.js 16 규칙은 `docs/next16-notes.md`를 먼저 읽는다.

## 스택
- Next.js 16.4 (App Router, `cacheComponents: true`, `partialPrefetching: true`, Turbopack), React 19.3, TypeScript strict
- Tailwind CSS v4 — 토큰은 `src/app/globals.css`의 `@theme` (Figma 변수와 1:1)
- MDX: `@next/mdx` + `remark-frontmatter`·`remark-gfm`·`rehype-slug`, 메타데이터는 `gray-matter` + `zod`
- 검색: MiniSearch(빌드 시 인덱스)
- 테스트: Vitest(단위, jsdom) · Playwright(E2E, 운영 빌드 대상)
- 아이콘: `lucide-react` (stroke 1.75, Figma 아이콘과 같은 선 스타일)

## 폴더
```
content/                     # MDX 원고 (저장소에 포함)
  courses/<course>/<NN>-<slug>.mdx
  guides/<tool>/<slug>.mdx
  prompts/<slug>.mdx
src/
  app/                       # 라우트
  components/
    ui/                      # P1 공통 부품 (Button, Tag, Chip, Input, Modal …)
    layout/                  # Header, Footer, MobileBottomBar, Container
    content/                 # PromptBlock, Callout, Figure 등 MDX 본문 부품
    learn/  guide/  prompt/  # 기능별 부품 (P4, P5)
  lib/
    content/                 # 로더·스키마 (서버 전용)
    progress/                # 진도·북마크 저장 어댑터 (지금은 localStorage, P3에서 Supabase)
    analytics.ts flags.ts monitoring.ts site.ts
  mdx-components.tsx
tests/unit  tests/e2e  tests/fixtures
```

## 디자인 규칙 (Figma v6과 동일)
- 흰 종이 + 검정 글씨 + 3색 펜: 파랑 `accent`(버튼·링크·현재 위치), 빨강 `pen-red`(표시·오답·주의), 노랑 `highlight`(핵심 구절, `.hl`)
- 글꼴: Pretendard Variable 하나로 위계(Windows 100% 배율에서도 또렷함). 빨간펜 손글씨(`.pen`, Nanum Pen Script)는 10자 안팎 짧은 메모에만
- 글자 크기 최소: 본문 17 / 작은 글 16 / 캡션 14 / 라벨 13. 12px 이하 금지 → Tailwind `text-body`, `text-body-sm`, `text-caption`, `text-label`, `text-h1`… 사용
- 모서리: 버튼·입력·태그·칩 `rounded-control`(6) / 카드·표·패널 `rounded-card`(8) / 채팅 입력창·말풍선 `rounded-chat`(14). 알약(999) 금지
- 그림자는 모달·드롭다운만(`shadow-popover`). 구분은 1px 선(`border-border-default`)과 여백
- 왼쪽 정렬, 콘텐츠 폭 1200(`max-w-content`), 본문 폭 720(`max-w-prose`)
- 금지: 그라데이션, 이모지 아이콘, 가운데 정렬 히어로, 링크 끝 "→", 범용 카피
- 화면에 설계 메모·주석·"(예시)" 같은 문구를 넣지 않는다

## 접근성
- 버튼·링크 터치 영역 44px 이상(L 버튼 52), 체크박스 24px 이상, 키보드로 모두 조작
- 초점: 전역 `:focus-visible` 파란 2px 링 유지(덮어쓰지 않음)
- 색만으로 구분 금지(오답 = 빨간 빗금 + "오답" 글자), 입력창은 항상 위에 라벨, 오류는 빨간 글자 + 아이콘 + 고치는 방법
- 모달·서랍·시트: 포커스 트랩, ESC 닫기, 닫으면 열었던 버튼으로 포커스 복귀, `aria-modal`, 배경 스크롤 잠금

## 코드 규칙
- 서버 컴포넌트가 기본. 상호작용이 필요한 부품만 `"use client"`
- 콘텐츠 페이지는 정적으로: 서버 코드에서 `cookies()`·`headers()`·`searchParams` 금지, 동적 라우트는 `generateStaticParams`(최소 1개)
- `useSearchParams`를 쓰는 클라이언트 부품은 반드시 `<Suspense>` 안에
- 세그먼트 설정 `dynamic`·`dynamicParams`·`revalidate`·`runtime` 금지(빌드 에러)
- 퀴즈 정답·해설은 `import "server-only"` 모듈에서만 읽고 클라이언트로 보내지 않는다
- GA4 이벤트는 `lib/analytics.ts`의 `track()`으로만. 개인정보(이메일·닉네임·입력 내용) 금지
- 기능 스위치는 `lib/flags.ts` (KAKAO_LOGIN · COMMUNITY · ADS · VIDEO)
- `console.log` 금지, 에러는 `lib/monitoring.ts`의 `reportError()`
- 불변 업데이트(스프레드), `any` 금지, 공개 함수·props 타입 명시
- 파일 400줄 이하 권장, 800줄 상한

## 문구
- 한국어, 하는 일을 그대로 말한다("가이드 찾기", "강의 보기"). 아이콘만 있는 버튼 금지(복사 아이콘 옆엔 "복사")
- 사이트 이름: 프롬핏. 코스: 초급 · 중급 · 고급

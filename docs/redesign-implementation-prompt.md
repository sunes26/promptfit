# 프롬핏 리디자인 구현 프롬프트 (다른 컴퓨터용)

아래 `---` 이후 전체를 Claude Code 새 세션에 그대로 붙여 넣으세요.
시작 전 확인할 것은 맨 아래 "실행 전 체크리스트"에 있어요.

---

## 역할과 목표

너는 PromptFit(한국어 초보자용 무료 AI 학습 사이트)의 리디자인 구현 총괄이야.
Figma에 완성된 "4안(라이브러리 느낌, 파랑+틸)" 시안을 `src`에 구현해. 시안은 데스크톱 14화면 + 모바일 13화면이야.
기능과 데이터 로직은 바꾸지 않고 **보이는 부분(스타일, 레이아웃, 컴포넌트 마크업)만 새 디자인으로 교체**하는 작업이야.

## 먼저 읽을 것 (코드 작성 전 필수)

1. `AGENTS.md`: 이 프로젝트의 Next.js는 학습 데이터와 다르다(16.x). 코드 쓰기 전 `node_modules/next/dist/docs/`에서 쓸 API(app router, `next/font`, `next/image`, metadata, route types)를 확인하고 deprecation을 따른다.
2. `docs/design-plan.md`, `docs/design-research.md`: 디자인 배경. 단, 3안 계획서는 폐기됐고 **최종 방향은 아래 4안**이다.
3. 현재 구조 파악: `src/app` 라우트, `src/components/{analytics,bookmark,content,guide,home,layout,learn,legal,me,prompt,search,ui}`, 테스트 설정, `package.json` 스크립트(lint, typecheck, test, build; CI는 route types 생성 후 typecheck).

## 디자인 원본 (Figma)

- 파일: fileKey `XrkOfIa3dDfgNzYVEw9MOt` (https://www.figma.com/design/XrkOfIa3dDfgNzYVEw9MOt)
- Figma MCP(`get_design_context`, `get_screenshot`, `get_metadata`, `download_assets`)로 읽어. 스크린샷은 참고용이고 **구조는 `get_design_context`로 읽어 시멘틱 마크업으로 새로 짠다**. 스크린샷/이미지로 화면 전체를 대체 금지.
- 페이지 "프롬핏 4안 · 전체 페이지"(데스크톱 1440px)

| 라우트 | 노드 ID |
|---|---|
| 디자인 토큰·UI 키트 (`dev/ui` 대응) | 29:5 |
| `/` 랜딩 | 29:137 |
| `not-found` | 29:376 |
| `/courses` | 31:2 |
| `/courses/[course]` | 31:123 |
| `/courses/[course]/[lesson]` | 31:244 |
| `/courses/[course]/complete` | 31:360 |
| `/guides` | 33:2 |
| `/guides/[tool]` | 33:100 |
| `/guides/[tool]/[slug]` | 33:189 |
| `/prompts` | 33:284 |
| `/prompts/[slug]` | 33:393 |
| `/search` | 33:477 |
| `/me` | 34:2 |
| `/terms` | 34:111 |
| `/privacy` | 34:180 |

- 페이지 "프롬핏 4안 · 모바일"(390px): 랜딩 35:3, 코스 목록 35:51, 코스 상세 35:123, 레슨 35:175, 코스 완료 35:233, 가이드 허브 36:2, 가이드 상세 36:67, 템플릿 목록 36:105, 템플릿 상세 36:179, 검색 36:229, 내 학습 36:266, 약관 36:345, 404 36:373. (개인정보는 약관과 같은 구조, 레슨 전체 보기 `/all`은 레슨과 같은 구조로 처리)
- 사용 이미지 원본은 첫 페이지의 생성 이미지 프레임: 히어로 22:2, 계단 22:3, 말풍선 22:4, 클립보드 22:5, 사진 3종 22:6/22:7/22:8, 트로피 29:2, 물음표 말풍선 29:3 (그 외 22:9~22:15 아이콘·배너·마스코트). 이 이미지들은 Figma에서 내려받아 `public/images/`에 최적화(webp/avif, 적정 크기)해서 넣고 `next/image`로 쓴다.
- 이미지는 AI 생성물이다. 이미지 옆 주석이나 `docs/`에 "AI 생성 이미지, 라이선스/표기 확인 필요"를 남겨라.

## 디자인 시스템 (Tailwind v4 `@theme` 토큰으로 정의)

- 색: Primary `#2F6BF2`, Accent(틸) `#0E9F8E`, Ink `#16203A`, Gray `#5B6478`, Line `#E8ECF4`, Surface `#F4F6FA`, Mint `#EAF6F5`, Lavender `#EEEAFD`, Warning `#FF6B3D`, Error `#E5484D`. 흰 배경.
- 반경 10/14/18/26, 카드 그림자는 아주 옅게(`0 6px 18px rgba(0,0,0,.05)`).
- 폰트: 시안은 Noto Sans KR 대체였다. **실제는 Pretendard Variable**을 `next/font/local`로 로드(weight `45 920`). 한글: `word-break: keep-all`, 제목 자간 -2~-3%, 본문 행간 165~185%. 본문 15~17px.
- 데스크톱 컨테이너 1440 기준 좌우 72px. 모바일 390 기준 좌우 20px. 중간(768~1280)은 시안이 없으니 자연스럽게 보간한다.
- 모바일: 헤더(로고, 검색, 메뉴), 하단 탭바(코스/가이드/템플릿/내 학습), 템플릿 상세 하단 고정 복사 바, 카드 1열, 주요 버튼 전폭.
- 모션은 사용자 동작에 반응하는 것만(복사, 채점, 열기/닫기). 섹션 페이드업, 모든 카드 호버 효과 금지. `prefers-reduced-motion` 존중.
- 버튼 터치 영역 44px 이상, 키보드 포커스 링 필수, 대비 WCAG AA.

## 지켜야 할 제약

- 기능·데이터·API(`course-requests`, `error-reports`, `quiz/grade`, 진행 저장, 북마크, 검색 인덱스, `llms.txt`)는 건드리지 않는다. props 인터페이스를 바꿔야 하면 이유를 적고 영향 범위를 같이 고친다.
- 기존 SEO/GEO(메타데이터, JSON-LD, sitemap, llms.txt), 성능 튜닝, 분석 이벤트를 유지한다. 회귀 시 되돌린다.
- 시안의 샘플 숫자(진행률 40%, 정답률 80%, "가이드 4개" 등)는 **예시**다. 실제 데이터로 바인딩하고, 없는 데이터는 만들지 않는다. 근거 없는 후기·수강생 수·규모 자랑 금지.
- 시안에 있어도 현재 기능이 없는 요소(예: 로그인 상태 의존 UI, "ChatGPT에서 열기")는 구현하지 말고 목록으로 보고한다.
- 불변성, 작은 파일(200~400줄, 최대 800), 함수 50줄 미만, 사용자 입력 검증, 비밀값 하드코딩 금지(전역 규칙).
- 테스트: 기존 테스트가 깨지면 구현을 고치고(테스트가 틀린 경우만 수정), 새 컴포넌트/동작은 먼저 테스트(RED→GREEN). 목표 커버리지 80%.

## 작업 방식: 단계별 + 병렬

새 브랜치 `dev/redesign`을 `dev/p1-p5`에서 만든다. 단계마다 커밋(conventional commits, 예: `feat(ui): ...`). 푸시하지 마라.

### Phase 0. 기반 (직렬, 네가 직접 또는 에이전트 1개)
1. 위 문서/Next 16 문서 읽기, 현재 구조·테스트 상태 확인(`lint`, `typecheck`, `test`, `build`가 먼저 통과하는지 기준선 기록).
2. Figma 키트(29:5)에서 토큰 추출 → Tailwind v4 `@theme`, Pretendard 로드, 전역 스타일.
3. `components/ui` 프리미티브(Button, Chip/Tag, Card, Input, Callout, ProgressBar, CodeBlock(복사), QuizOption, Breadcrumb, TOC 등)와 `components/layout`(Header 데스크톱/모바일, 하단 탭바, Footer)을 시안대로 구현. `dev/ui` 페이지를 키트와 맞춘다.
4. 이미지 에셋을 `public/images/`로 내려받아 최적화하고 `src/lib`(또는 기존 위치)에 에셋 맵을 만든다.
5. 검증 후 커밋. **이 단계가 끝나야 Phase 1을 시작한다.**

### Phase 1. 병렬 구현 (Workflow 또는 Agent 도구로 동시에 실행)
파일이 겹치지 않도록 **라우트 그룹별 에이전트**를 나눈다. 각자 `isolation: "worktree"`로 독립 작업트리에서 작업하고 자기 담당 파일만 수정한다. 공용 프리미티브/토큰/레이아웃은 수정 금지(필요하면 보고만).

| 에이전트 | 담당 | 수정 가능 범위 |
|---|---|---|
| A 랜딩·공통 페이지 | `/`, `not-found`, `/terms`, `/privacy` | `app/page`, `components/home`, `components/legal`, `not-found` |
| B 코스·학습 | `/courses`, `[course]`, `[lesson]`, `[lesson]/all`, `complete` | 해당 `app` 라우트, `components/learn`, `components/content`(학습용) |
| C 가이드 | `/guides`, `[tool]`, `[tool]/[slug]` | 해당 라우트, `components/guide` |
| D 템플릿·검색 | `/prompts`, `[slug]`, `/search` | 해당 라우트, `components/prompt`, `components/search`, `components/bookmark` |
| E 내 학습 | `/me` | `app/me`, `components/me` |

각 에이전트 공통 지시:
- 담당 Figma 노드의 데스크톱+모바일 시안을 `get_design_context`로 읽고 시멘틱 마크업으로 구현. 반응형 한 벌로 처리(Tailwind 브레이크포인트).
- 기존 테스트 유지, 새 동작은 테스트 먼저. 끝나면 `lint`, `typecheck`, `test`, 담당 라우트 `build` 확인.
- 완료 보고에 포함: 변경 파일, 시안과 다르게 한 부분과 이유, 구현하지 못한 시안 요소, 공용 컴포넌트에 필요했던 변경 제안.

### Phase 2. 통합과 검증 (직렬, 병렬 리뷰 허용)
1. 각 작업트리 결과를 `dev/redesign`에 병합하고 충돌을 해결한다.
2. 병렬 리뷰어 3개 동시 실행: `code-reviewer`(코드 품질), `security-reviewer`(입력 검증, XSS 등), 접근성/반응형 점검(키보드, 포커스, 대비, 320~1440 폭). CRITICAL/HIGH는 반드시 수정.
3. 전체 `lint`, `typecheck`(route types 생성 포함), `test`(커버리지 80%), `build` 통과.
4. 로컬 서버를 띄워 모든 라우트를 데스크톱(1440)과 모바일(390)에서 스크린샷으로 시안과 대조하고 차이를 수정. Lighthouse(성능, 접근성, SEO)를 기존 대비 회귀 없는지 확인.
5. 최종 보고: 구현한 화면 표, 시안과 다른 점, 미구현 요소, AI 생성 이미지 라이선스 확인 필요 사항, 남은 위험.

## 하지 말 것

- 확인 없이 푸시, PR 생성, 머지, 배포.
- 시안 전체 스크린샷을 이미지로 박아 넣기.
- 기능 로직 변경, 의존성 대량 추가(필요하면 이유와 함께 먼저 보고).
- 시안에 없는 새 디자인 요소를 임의로 추가.

---

## 실행 전 체크리스트 (사람이 할 일)

1. 이 문서와 `docs/design-plan.md`, `docs/design-research.md`는 아직 **커밋되지 않았어요.** 다른 컴퓨터에서 쓰려면 커밋·푸시하거나 직접 복사해야 해요. (이 PC의 `dev/p1-p5` 브랜치도 원격에 푸시되어 있어야 해요.)
2. 다른 컴퓨터의 Claude Code에 **Figma MCP가 연결되고 같은 계정으로 로그인**되어 있어야 해요. 파일에 접근 권한이 없으면 `get_design_context`가 실패해요.
3. 레포를 최신으로 받고 `pnpm install` 후 `dev/p1-p5`에서 시작해요.
4. 병렬 에이전트(worktree)와 Workflow를 쓰려면 세션에서 멀티에이전트 오케스트레이션을 허용한다고 말해 주세요. 예: 첫 메시지 끝에 "Workflow 도구로 Phase 1을 병렬 실행해도 좋아"라고 덧붙이기.
5. Figma에 생성된 AI 이미지는 7일 안에 내려받아야 해서, Phase 0의 이미지 내려받기를 먼저 하세요.

# 코스 재설계 구현 계획 (implementation-plan.md) — 2026-12-07

대상: `design.md`(2차 검토 반영본)를 `research/ai-curriculum` 브랜치의 코드와 콘텐츠로 옮기는 계획이다. **코드 변경 없음, 이 문서만 작성.**
전제: Next 16.5(`cacheComponents: true`, `ensureStatic = "navigation"`, `instant = false` 패턴 유지), React 19, Tailwind v4, Zod, Vitest, Playwright. Next API를 새로 쓰기 전에는 `node_modules/next/dist/docs/`를 먼저 읽는다(AGENTS.md).
용어: "새 강" = design.md 표의 번호, "기존 강" = 현재 `beginner-01..10`.

---

## 1. 현재 구조 요약

### 1-1. 파일 지도

| 영역 | 파일 | 역할 |
|---|---|---|
| 규격 | `content/README.md`, `src/lib/content/schema.ts` | 프런트매터 규격 v1. `LEVELS = ["초급","중급","고급"]`, `lessonSchema`(minutes, outcomes, videoId, quiz 2~3문항), `courseSchema`(status `open`/`coming-soon`, outline[], next) |
| 코스 목록 | `content/courses/courses.json` | 코스 3개(초급 open 10강, 중급·고급 coming-soon). outline 항목 = `{order,title,goal,minutes,quizCount}` |
| 강의 원고 | `content/courses/beginner/NN-slug.mdx` | 10편. 본문은 `<Concept>`→`<Example>`→`<Practice>` 정확히 한 번씩. 퀴즈는 프런트매터 |
| 로더 | `src/lib/content/{files,index,mdx,quiz.server}.ts` | `readContent`(gray-matter+zod), `getCourses/getLessons/getLesson`, `loadMdx`(동적 import), 정답은 `quiz.server.ts`(server-only)에서만 읽음 |
| 페이지 | `src/app/courses/page.tsx`, `[course]/page.tsx`, `[course]/complete/page.tsx`, `[course]/[lesson]/page.tsx`, `[lesson]/all/page.tsx`, `[lesson]/_data.ts` | 목록, 코스 소개(+Course JSON-LD), 수료, 강의(탭), 한 페이지 보기 |
| 강의 UI | `src/components/learn/*` (LessonView, LessonTabs, LessonSections, QuizPanel, QuizResult, QuizOption, LessonHeader, LessonSidebar, LessonCompleteModal, CourseRoadmap, ContinueBand, CourseCard …) | 4탭(개념·예시·따라 하기·확인 퀴즈), 완료 모달, 로드맵 |
| MDX 부품 | `src/mdx-components.tsx` + `src/components/content/{Callout,ChatDemo(Chat),Steps(Step),PromptBlock,Figure,CopyButton}.tsx` | 본문에서 쓸 수 있는 부품 |
| 진도 | `src/lib/progress/{types,schema,store,reducers,selectors,hooks}.ts` | localStorage `promptfit:progress:v1`, `useSyncExternalStore` |
| 내 기록 | `src/app/me/page.tsx`, `src/components/me/*` | 코스별 진도·북마크 표시 |
| 채점 API | `src/app/api/quiz/grade/route.ts`, `src/components/learn/quizClient.ts` | 서버 채점(정답은 제출 뒤에만), IP 해시 요청 제한, `MAX_ANSWERS = 5` |
| 발견성 | `src/lib/seo/{urls,jsonld,indexable,lesson-keywords}.ts`, `src/app/{sitemap.ts,llms.txt/route.ts,search-index.json}`, `src/lib/search/build-index.ts` | 사이트맵·llms.txt·검색 색인·Course/Article JSON-LD |
| 도구 탭 | `src/components/guide/GuideToolTabs.tsx` | **가이드 목록용 칩 필터일 뿐, 강의 본문 `<ToolTabs>`는 아직 없다.** 강의 본문의 도구별 설명은 `PromptBlock tool="claude"`·`Chat tool="..."` 정도 |
| 테스트 | `tests/unit/{content,quiz,grade-route,progress,sitemap,llms,seo-jsonld,search*,lesson-crumbs}.test.ts`, `tests/e2e/learning.spec.ts`, `src/components/learn/*.test.tsx` | 아래 1-7 |

### 1-2. 데이터 흐름

1. 빌드/요청 시 `getCourses()`가 `courses.json`을 zod로 검증해 읽고, `getLessons(course)`가 `listMdx("courses")`를 돌며 `readContent(rel, lessonSchema)`로 프런트매터를 검증한다. 운영은 `status: approved`만 공개(`isPublished`).
2. 강의 페이지(`[lesson]/page.tsx`)는 서버 컴포넌트다. `resolveLesson()`이 코스·강·이전/다음을 계산하고, `loadMdx(rel)`로 본문 컴포넌트를 불러온 뒤 **같은 `<Body>`를 세 번 렌더**한다. `panelComponents("concept"|"example"|"practice")`가 `Concept/Example/Practice` 중 하나만 통과시키고 나머지는 `null`로 만든다. 퀴즈는 `stripQuiz()`로 정답·해설을 뺀 문항만 `LessonView`에 넘긴다.
3. `LessonView`(클라이언트)가 탭 상태(`concept|example|practice|quiz`)를 들고, 주소 `#탭`/`?tab=`을 읽어 첫 탭을 정한다. `useLessonTracking`이 본 탭을 `progressStore.markTabSeen()`으로 저장한다.
4. 퀴즈 제출은 `QuizPanel` → `requestGrade()` → `POST /api/quiz/grade` → `gradeQuiz(lessonId, answers)`가 프런트매터의 `answerId`와 비교해 문항별 `{correct, correctOptionId, explanation}`을 돌려준다. 모든 문항이 `answers`에 있어야 응답한다. **전부 맞히면** 클라이언트가 `progressStore.recordQuiz` + `complete`(+ 마지막 강이면 `badge`)를 실행하고 완료 모달을 띄운다.

### 1-3. 진도 저장 방식과 키

- 저장소: `localStorage["promptfit:progress:v1"]`, 모양은 `ProgressState { version: 1, lessons, lastPosition, badges, waitlist, bookmarks }`. **로그인·서버 저장 없음**(질문 7의 "로컬 우선"과 이미 일치).
- **강 진도의 키는 `lessonId`(`beginner-03`) 하나**다. `LessonProgress { lessonId, courseId, tabsSeen: TabId[], quizPassedAt?, completedAt?, lastQuiz? }`. 상태는 `lessonStatus()`가 `completedAt`(완료) / `tabsSeen·lastQuiz`(시작) / 없음(미시작)으로 계산한다. 코스 진도 `deriveCourseView()`는 `input.total = course.outline.length`와 완료 수를 비교해 `complete`를 낸다. 코스 키 `courseId`는 `lastPosition`, `badges`에도 쓰인다.
- 저장 형식 검사는 손으로 쓴 `schema.ts`(TABS = 4개로 **닫혀 있음**). 모르는 탭 값이 오면 `ProgressParseError`로 저장값 전체를 버린다. 따라서 **TabId를 바꾸면 기존 사용자의 저장값이 통째로 날아갈 수 있어**, 값은 늘리기만 하고 지우지 않는다(§2-6).
- `id`·`slug`는 불변(README). URL은 slug, 진도는 id에 묶인다.

### 1-4. 퀴즈

- 프런트매터 `quiz[]`: `{id, question, options[2..5]{id,text}, answerId, explanation}`, 강당 **2~3문항**, 전부 객관식. 정답·해설은 서버만 안다.
- 통과 = 전 문항 정답(여러 번 재시도 가능, 틀린 문항만 다시 풀기). 서술형·자가 채점·누적 문항·복습 문항 개념이 **없다**.

### 1-5. 본문 MDX 부품

`PromptBlock`(복사 버튼, `tool` 속성), `Callout`(`type`), `Figure`(src·alt·width·height), `ChatDemo`/`Chat`(전/후 말풍선), `Steps`/`Step`(title), `<mark>`. 구획 `Concept/Example/Practice`. **없는 것**: `Fact`, `ToolTabs`, 더 보기, 저장 지점, 막힐 때 상자, 용어 풀이, 자가 점검 체크, 확인 3분 기록.

### 1-6. 발견성

- `urls.ts`(사이트맵): `status === "open"` 코스와 그 강의만. 준비 중 코스는 `noindex` + 사이트맵 제외(`isCourseIndexable`). `llms.txt`도 open 코스만. 검색 색인(`build-index.ts`)은 `listMdx("courses")` 전부 중 `isPublished`인 강의의 본문을 `excerptFromMdx`로 평문화(JSX 태그 처리는 단순 정규식).
- `courseJsonLd`: `courseWorkload = PT${lessonCount*10}M`(강당 10분으로 **가짜 계산**), `isAccessibleForFree: true`, 무료 Offer.
- `lessonCrumbs`, `llms`, LessonHeader가 모두 "`${order}강`"을 쓴다 → 새 설계의 "0번 카드·선택 M1/E0"와 충돌(§2-12).

### 1-7. 테스트 현황(바꿔야 할 것)

- `tests/unit/content.test.ts`: 강의 파일명 = `NN-slug`(NN = order), 구획 3개 순서, alt, id·slug 중복, **강의 order가 코스 outline 안에 있음**, MDX 컴파일.
- `tests/unit/{quiz,grade-route}.test.ts`: 객관식 채점, 5답 제한. `progress.test.ts`: reducers/validator. `sitemap/llms/seo-jsonld/lesson-crumbs`: URL·카운트.
- `tests/e2e/learning.spec.ts`: **1강 slug `what-is-ai`, 문항 문구, "1강 완료", 다음 강 제목**을 직접 가리킨다 → 초급 콘텐츠를 갈아엎으면 반드시 같이 고친다.
- `src/components/learn/*.test.tsx`: LessonTabs, Quiz*, Course*, ContinueBand, RoadmapStatus.
- 콘텐츠 검수 명령 `pnpm content:validate`(= `vitest run tests/unit/content.test.ts`), CI는 lint → typecheck → test(e2e는 CI에 없음, 로컬 `pnpm test:e2e`).

### 1-8. 설계와의 간극 요약

| 설계 요구 | 현재 | 간극 |
|---|---|---|
| 4단계 + 전문가 숨김 | `LEVELS` 3개, `courses.json` 3개 | level·hidden 플래그·UI 필터 |
| 17/12+5/14+5/9강, 카드, 선택, 0번 | 강 번호 = order = 파일명 = "N강" | 번호 표시와 정렬 분리, 선택 트랙 |
| 강 메타(읽기·실습 분, 카드, 안전 카드, 저장 지점, 유료, 선수) | `minutes` 하나 | 필드 추가 |
| `<Fact>` + 확인일 | 없음 | 데이터·컴포넌트·검사·리포트 |
| 도구 탭 + 1강 선택 기억 | 없음 | 선호 저장소·`ToolTabs`·선택 화면 |
| 4칸(오늘 할 일/해 보기/확인 3분/퀴즈) + 더 보기 | 4탭(개념/예시/따라 하기/퀴즈) | 구획·탭·진도 TabId |
| 서술·수정형, 누적·복습 문항 | 객관식 2~3 | 퀴즈 유형·채점 API |
| 이미 써 봤어요, 진단 5문항 | 없음 | 페이지·데이터·API |
| 용어 사전, 막힐 때 상자 | 없음 | 페이지·부품 |
| 기존 진도 호환 | id 키 | legacyIds, 합친 강 처리 |

---

## 2. 필요한 변경 목록

원칙: **(a) 추가만 하고 기존 값은 지우지 않는다(additive)**, (b) 새 필드는 기본값을 줘서 기존 원고가 그대로 통과하게 한다, (c) 낡은 레이아웃(`classic`)과 새 레이아웃(`v2`)이 한동안 공존하다가 마지막에 `classic`을 제거한다. 그래야 청크마다 독립 배포가 된다.

### 2-1. 스키마 필드 (`src/lib/content/schema.ts`)

설계가 실제로 요구하는 것만 넣는다. 아래 외의 필드(예: 난이도 별점, 태그)는 만들지 않는다.

**`LEVELS`**: `["초급","중급","고급","전문가"]`. 영향: `course-stats.ts`의 `TAG_LEVEL`, `src/components/ui/Tag.tsx`의 `Level` 타입(`expert` 추가), 색 토큰. `lessonSchema.level`/`courseSchema.level` 공용.

**`courseSchema` 추가**
```ts
visibility: z.enum(["public", "hidden"]).default("public"),   // 전문가 = hidden
// outline 항목
track: z.enum(["core", "optional"]).default("core"),
code: z.string().optional(),            // 표시 번호: "0", "M1", "E0" (없으면 order)
isCard: z.boolean().default(false),
readMinutes: z.number().int().min(0).optional(),
practiceMinutes: z.number().int().min(0).optional(),
```
- `hidden` 코스: `/courses` 목록·사이트맵·llms·검색·홈 카드·"다음 코스" 링크에서 제외하고, 직접 주소는 404(`generateStaticParams`에서도 제외). `status`는 `coming-soon` 유지(공개 시 `visibility: public`으로만 바꾸면 되게).
- `getVisibleCourses()`를 `src/lib/content/index.ts`에 추가하고, **사용처 전부**를 교체한다: `courses/page.tsx`, `[course]/page.tsx`(generateStaticParams), `app/page.tsx`(홈), `me/page.tsx`, `urls.ts`, `llms.txt/route.ts`, `not-found.tsx`, `NextCourseWaitlist`·`CourseRelated`(고급의 `next: "expert"`는 hidden이면 표시 안 함).
- 완료 판정: `deriveCourseView`의 `total`을 **core 강의 수만**으로 계산(선택 트랙은 수료에 불포함, 별도 "선택 모듈" 목록으로 표시). `CourseProgressInput.total`/`orders`에 core만 담고 optional은 `optionalLessons`로 분리.

**`lessonSchema` 추가** (`z.object` → 기본값 포함)
```ts
layout: z.enum(["classic", "v2"]).default("classic"),    // 마이그레이션용, 마지막 청크에서 제거
track: z.enum(["core", "optional"]).default("core"),
code: z.string().optional(),                              // "0", "M1", "E0"
readMinutes: z.number().int().min(0).max(30).optional(),  // v2 필수
practiceMinutes: z.number().int().min(0).max(40).optional(), // v2 필수
// minutes는 유지: v2에서는 read+practice와 같아야 한다(테스트로 강제). 외부(outline, JSON-LD, 검색)가 계속 minutes를 쓴다.
isCard: z.boolean().default(false),                       // 5~7분 카드(분량 상한 7)
safetyCard: z.boolean().default(false),                   // 초급 3·4강. "건너뛸 수 없는 안전 카드"(mustPass 역할)
savePoints: z.array(z.object({ id: slug, label: z.string() })).max(4).default([]),
needsPaid: z.enum(["none", "optional", "required"]).default("none"),
freeAlternative: z.string().optional(),                   // needsPaid != none 이면 필수(refine)
prereq: z.array(z.string()).default([]),                  // 선행 강 id. 선택 모듈·고급 사전 체크용
legacyIds: z.array(z.string()).default([]),               // 이 강이 대신하는 옛 강 id(진도 호환, §2-9)
mergedInto: z.string().optional(),                        // 합쳐서 사라진 강의 새 slug(리다이렉트)
lifeVersion: z.boolean().default(false),                  // 실습에 생활 버전이 있음(본문 <Variant who="life"> 존재 검사)
```
- **`mustPass`는 `safetyCard`로 이름을 정했다**: 의미가 "통과 필수"가 아니라 "경험자 경로에서도 반드시 보여 줌"이라서다(§2-8). 하드 차단은 하지 않는다(§4 결정 6).
- **`factRefs`는 프런트매터에 두지 않는다.** 본문의 `<Fact id="…"/>`에서 빌드 때 자동 추출(`extractFactRefs(body)`)해야 두 곳 관리 문제가 안 생긴다. 검사만 한다(§2-3).
- **`quiz` 문항**(§2-7 참고): `min(2).max(3)` → `min(3).max(5)`(v2 = 재인1·적용1·서술1, 누적 강은 5). classic 강은 기존 2~3 유지(`superRefine`으로 layout별 검사).
- **`order`**: 코어는 1..N 연속, 선택 트랙은 101부터(`M1 → 101`). 표시는 `code ?? order`.
- **파일명 규칙**: 코어 `NN-slug.mdx`(NN = order, 두 자리), 선택 `m1-slug.mdx`/`e0-slug.mdx`. `content.test.ts`의 파일명 검사를 이 두 형태로 수정. 기존 파일은 `git mv`로 이름만 바꾼다(id·slug·내용 연속성 유지). `slug` 예약어 금지 목록(`all`, `complete`, `experienced`, `diagnostic`)을 테스트로 추가.
- **본문 구획 검사 `checkLessonSections(body, layout)`**: classic = 현재와 동일. v2 = `<Today>`, `<Practice>`, `<Check>`가 순서대로 정확히 1회, `<More>`는 0~1회(그 안에 `<Concept>`·`<Example>`·`<SelfCheck>` 선택), `<Stuck>` 0~1회. 카드(`isCard`)·안전 카드는 `<Today> <Practice> <Check>`만 허용(최소 구조).

**`courses.json` 모양**: 지금 한 파일이 4개 코스로 커지고 청크가 서로 같은 파일을 건드리므로 **`content/courses/<slug>/course.json`으로 쪼갠다**(`getCourses()`가 폴더를 읽어 `outline.order`가 아닌 정해진 `courseOrder = ["beginner","intermediate","advanced","expert"]` 순으로 정렬). `readJson`/`courseSchema`는 그대로 쓴다. 이렇게 하면 §3의 콘텐츠 청크(초급/중급/고급/전문가)가 같은 파일을 안 건드려 병렬이 된다. 분리가 부담이면 대안은 courses.json 유지(병렬 시 이 파일만 순차).

`outline`은 **아직 안 쓴 강의의 자리**와 로드맵 표시를 위해 유지하되, 공개된 강의는 런타임에 강의 메타로 덮어쓴다(`getCourseOutline(course)`: 공개된 강의의 title·minutes·isCard·code는 lesson 메타 우선). 두 곳 불일치를 테스트가 아니라 구조로 없앤다.

### 2-2. 전문가 레벨 + 숨김

- `courses/expert/course.json`: `level: "전문가"`, `status: "coming-soon"`, `visibility: "hidden"`, 9강 outline(제목은 design §3-5 표). 강의 mdx는 아직 없다.
- 고급 course.json의 `next`는 `"expert"`를 가리켜도 되지만 `getVisibleCourses`가 걸러 UI에는 안 나온다. 사이트맵·llms·검색·`/courses/expert`(404) 확인 테스트 추가(`tests/unit/sitemap.test.ts`의 기존 "준비 중 코스 제외" 항목을 hidden까지 확장).
- 홈/코스 목록 문구("중급·고급은 준비 중이에요", `courses/page.tsx`의 DESCRIPTION) 갱신. 전문가는 언급하지 않는다.

### 2-3. `<Fact>` 부품 + 사실 데이터 (단일 출처)

**데이터**: `content/facts/facts.json` (courses.json과 같은 JSON+zod 패턴. YAML 신규 의존성을 피한다).
```jsonc
{
  "policy": { "warnAfterDays": 90, "reportAfterDays": 150 },   // 제안값, 첫 분기 뒤 조정(design §7-3)
  "facts": [
    { "id": "claude.free.upload-limit", "kind": "limit",        // price|limit|menu|policy|number|law|model-role
      "value": "…", "tools": ["claude"],
      "sourceUrls": ["https://…", "https://…"],               // H는 2개 이상(design §7-4: 2곳)
      "verifiedAt": "2026-12-07", "confidence": "H",          // H|M|L
      "owner": "haeseong", "note": "" }
  ]
}
```
- 스키마 `factSchema`/`factsFileSchema`를 `schema.ts`가 아니라 **`src/lib/content/facts.schema.ts`**(새 파일, 200줄 규칙)에 둔다. 규칙: `confidence: "H"`는 `sourceUrls ≥ 2`, `"M"`은 ≥ 1, `"L"`은 데이터에 둘 수는 있으나 **참조되면 빌드 실패**.
- 로더 `src/lib/content/facts.ts`(server-only): `getFact(id)`, `getFacts()`, `extractFactRefs(body)`(정규식 `<Fact\s+id="([^"]+)"`), 퀴즈 문자열용 `resolveFactTokens(text)`(`{{fact:id}}` 치환 → 퀴즈 해설도 같은 Fact를 가리키게 함, design §4 "사실 신선도").
- 컴포넌트 `src/components/content/Fact.tsx`(서버): `<Fact id="…" />` → 값 + 작은 확인일 표시(`<time dateTime>`; M이면 "확인일 2026.12.07" 항상 병기). 없는 id는 **빌드 중 throw**(조용히 빈 값 금지).
- **낡음 표시는 서버에서 `new Date()`를 쓰지 않는다**: `cacheComponents` 프리렌더 중 현재 시각 접근은 제한될 수 있다(구현 전에 `node_modules/next/dist/docs`의 cacheComponents/prerender 문서로 확인). 그래서 서버는 `verifiedAt`만 출력하고, **작은 클라이언트 섬 `FactStamp`**(`useHydrated` 이후 `Date.now()` 비교)가 90일 초과 시 "확인한 지 오래됐어요" 스타일을 붙인다. 하이드레이션 전에는 중립 표시.
- 등록: `src/mdx-components.tsx`에 `Fact` 추가.
- **검사(빌드 실패 vs 리포트)**
  - 실패: 존재하지 않는 id 참조, `L` 참조, `value` 비어 있음, 같은 `id` 중복. (`tests/unit/facts.test.ts`, 기존 `content.test.ts`가 쓰는 `listMdx/readContent`로 모든 mdx 본문 스캔)
  - 경고(테스트는 통과, `console.warn` + 리포트): 강의 `lastVerified`가 포함 Fact의 `verifiedAt` 최대값보다 오래됨; 본문 직접 금액/모델명 정규식 일치(예: `\d[\d,]*\s*(원|달러|\$)`, 모델명 패턴 목록은 `content/facts/patterns.json`); `verifiedAt`이 90일 초과.
  - **150일 초과는 실패하지 않고 리포트**: `pnpm facts:report`(`scripts/facts-report.mjs`, facts.json만 읽는 순수 Node 스크립트, 종료 코드 0, 표 출력 + `--json`) + CI에 비차단 단계 추가(`.github/workflows/ci.yml`의 Test 뒤 `continue-on-error: true`). 주 1회 알림은 선택 청크(예약 워크플로로 이슈 생성, §3 C12).
  - 주의: design §4와 §7-3이 강의 `lastVerified`와 Fact 날짜 관계를 서로 다르게 쓴다(§4: "가장 오래된 날짜 이상", §7-3: "최신 확인일보다 오래되면 경고"). **§7-3 기준(강의 날짜 < 포함 Fact 최신 확인일이면 경고)으로 구현**하고 문서 문구를 맞춘다(§4 결정 8).
- 링크 검사(주 1회 404)는 이번 범위 밖(P1), 대신 `sourceUrls` 목록은 `facts:report --links` 옵션으로 나중에 붙일 수 있게 구조만 둔다.
- 팩 정정(`facts.md` §5 1~16)은 **콘텐츠 선행 작업**이다: facts.json 초기 입력은 `docs/research/ai-curriculum/facts.md`를 사람이 옮기며 H/M/L을 확정한다(자동 변환 금지).

### 2-4. 도구 선택 기억과 `<ToolTabs>`

- **선호 저장소**: 진도와 분리해 `src/lib/prefs/{types,schema,store,hooks}.ts`, 키 `promptfit:prefs:v1`, `useSyncExternalStore`(progress store와 같은 패턴을 복사하되 파일은 독립). 모양:
  ```ts
  interface Prefs { version: 1; tool?: "chatgpt"|"claude"|"gemini"|"etc"; audience?: "work"|"life";
    diagnostic?: { at: string; startLessonId: string; mustSee: string[] } }
  ```
  로컬 저장만(질문 7 기본값). 개인정보 문구(`/privacy`)에 "이 기기에만 저장되는 선택값" 한 줄을 추가한다.
- **`ToolTabs`** `src/components/content/ToolTabs.tsx`(클라이언트) + MDX 사용법:
  ```mdx
  <ToolTabs>
    <ToolTab tool="chatgpt" verified="2026-12-07">…화면 클릭 순서…</ToolTab>
    <ToolTab tool="claude" verified="2026-12-07">…</ToolTab>
    <ToolTab tool="gemini" verified="2026-12-07" paid="required" freeAlt="…">…</ToolTab>
  </ToolTabs>
  ```
  - 서버 렌더에서는 세 패널이 모두 DOM에 있고(`hidden` 처리, `LessonTabs`와 같은 방식) 기본 활성은 **첫 탭**, 하이드레이션 후 `prefs.tool`이 있으면 그 탭으로 전환(서버 스냅샷 = 빈 값이라 불일치 없음). 사용자가 탭을 바꾸면 `prefs.tool`을 갱신(그 강 안에서만 바꾸는 임시 선택은 따로 두지 않고 "고른 도구가 바뀐다"로 단순화).
  - 각 탭에 **탭별 확인일**(`verified`, 필수 prop) 표시와 공통 문구 "화면 이름은 바뀔 수 있어요. 이름을 찾아 쓰세요". `paid` 속성이 있으면 탭 머리와 강 머리 양쪽에 "유료 필요(확인일 …, 대체 있음)" 크게 표시(`freeAlt` 필수).
  - `prefs.tool === "etc"`(이미 쓰는 도구) → 세 탭 위에 "원리는 같아요. 화면 이름만 달라요" 안내 상자.
  - 접근성: `role=tablist` 등은 `LessonTabs`를 일반화해서 재사용(`LessonTabs`는 `panels` 맵 + 탭 목록 API가 이미 범용이다). 새 파일에서 중복 구현하지 않는다.
- **`ToolChooser`** `src/components/content/ToolChooser.tsx`(클라이언트, 초급 1강 맨 앞): 큰 카드 3개(ChatGPT·Claude·Gemini) + "이미 쓰는 도구가 있어요(그대로 쓰세요)". 추천 1개는 `<Fact id="tool.recommended"/>`와 이유 `tool.recommended.reason` 두 줄(Fact 관리, 질문 8). 선택하면 `prefs.tool` 저장 + `track("tool_select", {tool})`.
- `GuideToolTabs`(칩 필터)는 건드리지 않는다.

### 2-5. 4칸 강의 레이아웃 (오늘 할 일 / 해 보기 / 확인 3분 / 퀴즈 + 더 보기)

- **MDX 구획**(새 파일 `src/components/learn/LessonSectionsV2.tsx`; 기존 `LessonSections.tsx`는 classic용으로 그대로 둔다):
  - `<Today>`: 1~2문장 상황 + 완성 장면 1컷(`Figure`/`ChatDemo`). 끝에 `<More>`가 자동으로 붙는 자리.
  - `<Practice>`: `Steps` + `PromptBlock` + "내 일로 바꿔 쓰기" + `<Variant who="work|life">` + `<SavePoint id="…"/>` + 상시 링크 `<StuckLink/>`.
  - `<Check>`: **확인 3분** 고정 UI. 본문은 강별 문구(확인할 것 1개 설명), 그 아래 자동으로 `CheckRecord`(클라이언트)가 3줄 체크를 그린다: ① 확인할 것 1개 해 봤어요 ② 올려도 되는 자료였는지 봤어요 ③ 결과를 저장했어요. 체크는 진도에 저장(§2-6 `check`).
  - `<More>`: `<details>`(기본 닫힘, `/all` 페이지에서는 `open`) 안에 `<Concept>`(핵심 한 줄 → 3~5단락 → 비유 → "쓰지 말아야 할 때" 박스), `<Example>`(Before/After), `<SelfCheck>`(점검표 항목 3~5, 체크박스, 저장하지 않음). 네이티브 `<details>`를 쓰는 이유: 서버 렌더·무스크립트·접근성이 공짜이고 시니어에게 단순하다.
  - `<Stuck>`: 막힐 때 상자(자주 막히는 곳 → 대처). `<StuckLink/>`가 해 보기 탭 상단에서 이 상자로 스크롤하거나 팝오버로 연다.
  - 용어 풀이: `<Term id="token">글자 조각</Term>` → `content/glossary.json`을 읽는 서버 컴포넌트가 `<abbr>`/눌러서 보는 풀이를 그린다(§2-11).
- **탭**: `LessonView`를 재사용하되 탭을 `today|practice|check|quiz`로. 표시 라벨 "오늘 할 일 / 해 보기 / 확인 3분 / 퀴즈". **탭 vs 한 화면 4칸**은 오너 결정(§4 결정 5): 기본안은 기존 탭 UI(검증된 컴포넌트·추적 재사용), `/all`이 한 화면 보기를 이미 제공.
- `page.tsx`: `lesson.layout === "v2"`면 `panelComponentsV2(show)`를 쓰고 패널 4개(today/practice/check는 같은 `<Body>`를 필터 렌더, quiz는 기존 `QuizPanel`)를 `LessonView`에 넘긴다. classic은 그대로.
- **강의 머리** `LessonHeader`: "읽기 N분 + 해 보기 M분(첫 시도 기준)", 카드 배지, 안전 카드 배지, **유료 필요/무료 대체**(크게), 준비물, 완료 기준 한 줄, 확인일, 이전 강 연결 한 줄(맡기기·설명하기·확인하기·책임지기 중 해당 낱말은 프런트매터 `frame: delegate|explain|verify|own` — 필요하면 추가, 본문 문구로 충분하면 필드 없이). 번호는 `code ?? order`(§2-12).
- `/all` 페이지의 `TOC` 상수(하드코딩된 개념/예시/따라 하기)를 layout별로 분기.
- 접근성/시니어: 본문 기본 글자 크기 한 단계 상향 토글은 P1(design §5 #16 전용 모드). 이번 범위는 `<details>`와 단순 구조까지.

### 2-6. 진도·저장 지점·확인 3분 (additive)

`src/lib/progress/{types,schema,reducers,store,selectors}.ts` 변경, `version`은 **1 유지**(옛 코드가 새 필드를 무시해도 안전하도록 필드만 추가).
```ts
type TabId = "concept" | "example" | "practice" | "quiz"        // 기존 값 유지
           | "today" | "check";                                  // 새 값 추가(practice·quiz는 공용)
interface LessonProgress { …기존…
  savePoints?: string[];                                          // 도달한 저장 지점 id
  check?: { verified?: boolean; safeToUpload?: boolean; saved?: boolean; at: string };
  selfChecks?: Record<string, number>;                            // 서술형 질문 id → 체크한 요소 수
}
```
- `schema.ts`의 `TABS`에 `today`,`check`를 **추가**, 새 필드는 모두 optional로 검사.
- 읽기 호환: 주소 `#concept`/`#example` → v2 강에서는 `today` 탭을 열고 `<More>`를 펼친다. `lastPosition.tab`이 `concept`이면 `deriveCourseView`의 resume 탭을 `today`로 매핑(`TAB_LABEL`에 새 값 추가, `course-progress.ts`).
- 리듀서/스토어: `reduceSavePoint`, `reduceCheck`, `reduceSelfCheck` + `progressStore.markSavePoint/saveCheck/saveSelfCheck`. 선택적: `lessonStatus`는 그대로(완료 = `completedAt`).
- **완료 규칙**: 지금처럼 "퀴즈 통과 → completedAt". v2는 "객관식 전부 정답 + 서술형을 한 번 확인(`내 답 확인하기` 누름)"이 통과(§2-7). 확인 3분 체크 여부는 완료 조건에 넣지 않는다(시니어가 막히면 안 됨. 기록률만 계측).
- 동기화 이벤트: 저장 키가 같아 다른 탭 동기화(`storage` 이벤트)는 기존 로직 그대로.

### 2-7. 퀴즈 v2: 서술·수정형, 자가 채점, 모범답안, 누적·복습

**프런트매터 `quiz[]`를 판별 유니온으로** (`type` 기본 `"choice"`, 기존 원고 그대로 통과):
```yaml
- id: q1           # 재인
  question: …
  options: [...]
  answerId: b
  explanation: "…{{fact:emergency.119}}…"
  reviewOf: beginner-03        # 선택. 이전 강 문항을 되묻는 복습 문항(초급 5강부터)
- id: q3
  type: open                   # 서술·수정형
  question: "다음 질문에서 빠진 요소 2개를 찾아 고쳐 쓰세요"
  choices:                     # 선택: "보기에서 골라도 됩니다"
    - { id: a, text: … }
  checks: ["목적이 들어갔다", "형식이 들어갔다"]           # 자가 채점용 '반드시 들어갈 요소' 2~3개
  modelAnswers: ["…", "…"]                                  # 모범답안 2개 이상(열린 문항)
```
- `quizQuestionSchema`를 `z.discriminatedUnion("type", [choice, open])`로. `open`: `checks` 2~3개, `modelAnswers` ≥ 2(정답이 열린 문항 규칙), `choices` 0~4개(정답 없음, 단지 보기 선택 옵션). 공통 안내문 "틀려도 점수에 영향 없어요. 나에게 보여 주는 거울이에요"는 `QuizPanel`에 고정(프런트매터 아님).
- **정답 비공개 원칙 유지**: `modelAnswers`·`checks`는 `stripQuiz`에서 빠지고 `quiz.server.ts`만 읽는다. 클라이언트 `PublicQuizQuestion`은 `{id, type, question, options|choices}`.
- **채점 API** (`quiz.server.ts` / `grade/route.ts`):
  - `gradeQuiz`는 choice 문항만 채점. open 문항은 `answers[qid]`에 `"shown"`(내 답 확인하기를 누름)이 있어야 하고, 응답에 `{questionId, type:"open", checks, modelAnswers}`를 돌려준다. 누락이면 지금처럼 **아무것도 내려주지 않는다**(빈 제출로 모범답안만 받아 가기 방지 — 단, open 문항의 모범답안은 사실상 비밀이 아니므로 open은 "눌러서 보기" 한 번으로 허용하되 choice 정답은 기존 규칙 유지).
  - `allCorrect` = choice 전부 정답 && open 전부 `shown`. 서술형은 정오 판정을 하지 않는다. `MAX_ANSWERS`는 5 유지(누적 퀴즈 5문항 상한과 일치).
  - `{{fact:id}}` 토큰은 응답 직전 `resolveFactTokens`로 치환.
- **클라이언트**: `QuizPanel`에 open 문항 UI: 큰 입력칸(선택 사항, 저장하지 않고 화면 안에서만 씀) + "말로 해도 돼요(마이크 버튼은 키보드 음성 입력 안내)" 문구 + (있으면) 보기 선택 + "내 답 확인하기" → 모범답안 2개 + 체크박스(`checks`) → 체크 수를 `selfChecks`로 저장. `QuizOption`/`QuizResult` 분기 추가. 오답 해설 상단에 "왜 이 보기가 끌릴까요?" 한 줄은 `explanation`의 첫 문장 규칙(작성 가이드, 코드 변경 없음).
- **누적 퀴즈 문항**: 별도 타입이 아니라 **`reviewOf`가 달린 choice 문항**이다. 규칙: 초급 5강부터 모든 강의 퀴즈에 `reviewOf` 1개 이상(design §5 #12), 누적 위치 강(초급 5·10·15·17, 중급 4·8·12, 고급 4·9·13, 전문가 4·9)은 문항 5개 중 `reviewOf` 3개 이상. `reviewOf`는 **자기보다 앞 order의 같은 코스 강 id**여야 한다(테스트). 화면에는 "복습 · 3강에서" 작은 꼬리표.
- 완료 모달·로드맵 문구("N문항 중 …")는 choice 개수 기준, 서술형은 "생각해 보기 1개"로 분리 표기. `QuizResult`·`LessonCompleteModal` 테스트 갱신.
- 기존 `outline.quizCount`는 총 문항 수(open 포함)로 정의를 고정.
- 계측: `track("quiz_submit")` 유지, `selfChecks` 저장 시 `track("selfcheck_done", {lesson_id, checked})`(analytics `AnalyticsEvent`에 추가; `analytics.test.ts` 갱신). 6개 지표(design §8-5)용 이벤트는 §2-14.

### 2-8. "이미 써 봤어요" 경로 (안전 카드 강제)

- 코스 소개 `CourseHero`(초급)와 `ContinueBand`가 아닌 **코스 소개 첫 화면**에 보조 버튼 "이미 써 봤어요" → `/courses/beginner/experienced`(새 서버 페이지, `[course]/experienced/page.tsx`; 정적 세그먼트가 동적 `[lesson]`보다 우선하므로 slug 예약어로 금지).
- 페이지 내용: ① "먼저 3분 카드 2장" — `safetyCard: true`인 강을 `getLessons()`에서 자동으로 가져와 순서대로 큰 카드로 나열(링크 + 진도 체크 상태), ② 두 카드를 마치면 활성화되는 "초급 6강부터 시작" 버튼(+ 9·13강 바로가기). 하드 차단은 하지 않고, 카드 완료 여부는 `useCourseProgress` 기반 표시만.
- **안전 게이트 띠** `SafetyGateBanner`(클라이언트): 코스 안 안전 카드가 아닌 강, 그중 order가 안전 카드보다 뒤인 강을 열었는데 두 카드 중 완료 안 된 것이 있으면 강의 머리 위에 "먼저 3분 안전 카드 2장 보기" 링크 띠(닫을 수 있음, 닫음은 저장 안 함 = 다음에 다시 뜸). 제안: 소프트 게이트(§4 결정 6).
- 안전 카드(`safetyCard`)는 "최소 구조"만: `<Today> <Practice> <Check>`(+퀴즈 3문항), 분량 ≤ 7. 3강의 **학습 설정 끄기** 화면 문구는 도구 탭 + Fact(메뉴 이름 확인일)로.

### 2-9. 레벨 진단 5문항

- 데이터: `content/diagnostic/diagnostic.json`(정답·규칙은 서버 전용 읽기). 스키마 `diagnosticSchema`:
  ```ts
  questions: [{ id, measures: ["beginner-outcome-3"], safety: boolean,
                type: "choice"|"open", question, options, answerId?, checks?, modelAnswers? }]  // 5개, open(수행형: 약한 프롬프트 고쳐 쓰기) 1~2개
  rules: [{ when: { wrongSafety: true }, mustSee: ["beginner-03","beginner-04",…] },
          { when: { score: [0,2] }, start: "beginner-lesson-slug" }, …]
  ```
  검증(테스트): 문항 5개, `safety: true` 문항 ≥ 1이고 초급 성과 ③·④·⑥을 측정하는 문항 각 ≥ 1, 모든 `start`/`mustSee`가 실제 강 id.
- 페이지: `src/app/courses/diagnostic/page.tsx`(서버 껍데기 + 클라이언트 `DiagnosticForm`). 결과는 `POST /api/diagnostic/result`(채점 API와 같은 요청 제한·IP 해시 패턴, 별도 파일)이 `{recommended: {courseSlug, lessonSlug, label}, mustSee: [...], message}`를 반환. **"추천 시작 강: 초급 6강부터"** 문구, 불합격 문구 없음, 안전 문항을 틀리면 점수와 무관하게 "3·4·13·15강은 꼭 보세요".
- 저장: `prefs.diagnostic`(로컬). 코스 소개와 `/me`에 "진단 결과: 6강부터"를 작게 표시(계측 "추천 vs 실제 시작 강"은 `track("diag_result",…)`, `lesson_start`와 비교).
- 진입 링크: 코스 목록 상단, 코스 소개, `experienced` 페이지.
- 진단은 로그인 불필요, 서버는 상태를 저장하지 않는다(질문 7).

### 2-10. 용어 사전 + 막힐 때 상자

- `content/glossary.json`: `{ id, plain, term, firstLesson, body }[]`(design §4-1 표 15개로 시작). 스키마 검증, `firstLesson`은 실제 강 id.
- `/glossary` 서버 페이지(+ 사이트맵·llms·검색 추가, `urls.ts`·`build-index.ts` 수정)와 `<Term id>` 부품(첫 등장에서만 눌러서 보는 풀이; 모바일은 `BottomSheet`가 이미 있어 재사용).
- `<Stuck>`/`<StuckLink>`는 §2-5. 공통 막힘 목록(인증 문자, 링크 안 열림, 키 오류 등)은 강별로 쓰고 중복되는 것은 `content/stuck/*.mdx` 조각으로 빼서 `<Stuck use="signup-otp"/>`로 가져온다(P1, 처음엔 강 안에 직접).

### 2-11. 기존 사용자 진도 호환

기존 저장값: `beginner-01..10`의 `lessons[id]`(+ `badges.beginner`, `lastPosition.beginner`). 정책: **저장값을 이주(rewrite)하지 않고 읽는 쪽에서 해석**한다(되돌리기 쉽고 `ProgressParseError` 위험이 없다).

- 새 강은 `legacyIds`로 "내가 대신하는 옛 강"을 선언. 진도 선택자에 `effectiveStatus(state, ref)`를 추가: 자기 id **또는 `legacyIds` 중 하나라도** `done`이면 done. `LessonRef`에 `legacyIds?: string[]`, `deriveCourseView`/`CourseRoadmap`/`ContinueBand`/`/me`가 이 함수를 쓴다.
- 매핑(부록 A 표): 기존 id는 모두 유지하고(파일 `git mv`만), **합쳐서 사라지는 04는 `mergedInto: be-specific` + `hidden`(= outline·사이트맵·검색에서 제외, 옛 URL은 영구 리다이렉트)**, 새 강은 `beginner-11`부터 새 id. 03 완료자는 새 6강 완료, 04만 완료한 사람도 6강 완료로 본다(`legacyIds: ["beginner-04"]`).
- **수료 배지·"완료" 의미 변화**: 기존 10강 완료자는 새 17강 중 10개만 완료로 보인다. 처리: (1) `badges.beginner`는 지우지 않고 유지(획득한 사실은 보존), (2) 코스 소개·`/me`에 `CourseRevisionNotice`(클라이언트): `badges[courseId]`가 있고 `done < total`이면 "코스가 17강으로 개편됐어요. 새로 생긴 7강만 이어서 들으면 돼요" + 미완료 강 목록(진도는 그대로), (3) 완료 모달 문구는 `done === total`일 때만 "코스 수료". 코스에 `revision: number`(예: 2)를 두고 알림 닫기 상태를 `prefs`에 저장하는 것은 P1.
- `lastPosition.tab === "concept"` 같은 옛 탭은 §2-6의 읽기 호환으로 처리. 북마크는 id 기반이라 그대로.
- 중급·고급은 아직 mdx가 없고 localStorage에 진도가 있을 수 없어 호환 부담이 없다(id 자유: `intermediate-01..`, `advanced-00..`, 선택 `advanced-e0` 등).
- 테스트: `progress.test.ts`에 옛 저장값 fixture 5종(10강 완료+배지, 03만 완료, 04만 완료, `lastPosition.tab=concept`, 빈 값) → `deriveCourseView` 기대값.

### 2-12. 번호 표시(0번 카드, 선택 M/E 코드)

현재 `${order}강`이 `lessonCrumbs`, `LessonHeader`, `llms.txt`, 완료 모달("1강 완료"), 로드맵, 사이드바 곳곳에 하드코딩돼 있다. `src/components/learn/lesson-label.ts`(`lessonLabel({order, code, track})` → "6강" | "0번 카드" | "선택 M1")를 새로 만들어 모든 곳이 이 함수를 쓰게 바꾼다(grep: `강\``·`강"` 패턴, `lessonCrumbs`, `llms.txt/route.ts`, `LessonCompleteModal`, `LessonSidebar*`, `CourseRoadmap/RoadmapStep`). `PT${lessonCount*10}M` JSON-LD 계산도 `minutes` 합계로 교체(§2-13).

### 2-13. SEO · llms.txt · 검색 · 사이트맵 · JSON-LD

- 사이트맵(`urls.ts`)/llms/검색/JSON-LD: `getVisibleCourses()`, 합쳐진 강(`mergedInto`)·숨김 제외, `/glossary`, `/courses/diagnostic` 추가(진단은 `index` 허용, `experienced`는 `noindex`로 중복 방지). `experienced`·`diagnostic`은 크롤 가치가 있으면 사이트맵 포함(결정 12).
- `courseJsonLd`: `courseWorkload`를 `PT{합계 minutes}M`(core만)로, `numberOfCredits` 등 불필요 필드는 추가하지 않는다. 유료가 있는 코스(고급)는 `isAccessibleForFree`를 코스 단위로 판단: core 강 중 `needsPaid: required`가 있으면 `false`가 아니라 **그대로 true 유지 + `offers`에 설명을 달지 않음**(무료 대체가 모든 유료 강에 있으므로 무료 경로로 완주 가능 — 대체 실습이 없는 `required`는 테스트가 막는다).
- `articleJsonLd`: `dateModified = lastVerified` 유지. 카드·안전 카드는 `LearningResource`로 바꾸지 않는다(범위 밖).
- 검색 색인: `excerptFromMdx`가 JSX 태그를 정규식으로만 지워서 `<Fact id="x"/>`, `<ToolTab …>`, `<More>`가 평문에 새어 나올 수 있다 → ① `<Fact>`는 값으로 치환 후 평문화, ② 알려진 부품 태그 제거 목록을 `src/lib/search/mdx-text.ts`(새 파일)로 분리 + 단위 테스트(`search.test.ts`에 추가). 선택 트랙 강의도 색인(라벨 "선택"), 숨김 코스는 제외.
- `llms.txt`: 코스 줄에 "(핵심 N강 · 약 X시간 · 선택 M개)", 강 줄에 `lessonLabel`, 카드 표시. 테스트(`llms.test.ts`) 갱신.
- `search-index.json` 라우트·`index-url.ts`는 변경 없음(문서가 늘어날 뿐).
- 메타 설명(`description` 20~200자)에 시간·유료 정보를 넣을지는 작성 가이드로(코드 변경 없음).

### 2-14. 계측 이벤트 (design §8-5)

`src/lib/analytics.ts`의 `AnalyticsEvent`에 추가: `lesson_start`, `savepoint_reach`, `check3_saved`, `selfcheck_done`, `tool_select`, `diag_start`, `diag_result`, `log3_submit`(중급 1강). PII 규칙(키 이름 필터) 그대로. `analytics.test.ts` 갱신. 이탈률·오답률은 GA에서 집계하며 문항 id를 `question_id`로 `quiz_submit` 이벤트에 추가(주의: 키 이름에 `name/user` 포함 금지).

### 2-15. README 규격 v2 (`content/README.md`)

`content/README.md`를 규격 v2로 개정(스키마와 같은 PR): 폴더(코스 4개, `course.json`, `facts/`, `glossary.json`, `diagnostic/`), 프런트매터 새 필드, v2 구획·부품 목록(`Fact`, `ToolTabs/ToolTab`, `ToolChooser`, `Today/Practice/Check/More/Stuck/Term/Variant/SavePoint/SelfCheck`), 서술형 퀴즈 규격, 글쓰기 규칙 추가, **검수 체크리스트의 "사실·수치·가격 3곳 이상"을 "Fact 등록 시 공식 페이지 2곳 이상"으로 변경**(design §7-4), 모델명·금액 직접 기재 금지, 무료 계정 직접 실행 + PC/폰 둘 다 확인, 분기 점검 절차.

### 2-16. `lessonSchema.minutes` 일관성 검사 (테스트)

`content.test.ts`에 v2 규칙 추가: `minutes === readMinutes + practiceMinutes`; 실습 있는 강(`practiceMinutes > 0`)은 `minutes ≤ 25`; `isCard`면 `minutes ≤ 7`; `needsPaid ≠ none`이면 `freeAlternative` 필수; `savePoints[].id`가 본문 `<SavePoint id>`와 1:1; `lifeVersion`이면 본문에 `<Variant who="life">`; `prereq`·`reviewOf`·`legacyIds`가 실존·앞선 강; 퀴즈 규칙(재인·적용·서술 1:1:1, open은 ≥2 모범답안); 코스 outline과 공개 강 order 일치(옛 규칙 `outline에 order 존재` 유지).

---

## 3. 단계별 작업 순서 (PR 단위)

각 청크는 **단독으로 배포 가능**(기본값 덕에 기존 초급 10강은 계속 동작)하고, 마지막 줄에 추가할 테스트를 적는다. "파일"은 건드리는 곳이다.

### C1. 스키마·코스 구조 기반 (순차, 맨 먼저)
- 파일: `src/lib/content/{schema,index}.ts`, `content/courses/*/course.json`(분리, expert 추가), `content/README.md`(v2), `src/components/learn/course-stats.ts`, `src/components/ui/Tag.tsx`(+ 색 토큰), `src/lib/progress/{types,schema}.ts`(TabId `today|check` 추가, 새 선택 필드 optional 검사만 — **리듀서/UI 없음**), `src/lib/seo/{urls,indexable}.ts`, `src/app/{courses/page.tsx,courses/[course]/page.tsx,page.tsx,me/page.tsx,llms.txt/route.ts,not-found.tsx}`(`getVisibleCourses` 교체), `tests/unit/{content,sitemap,llms,progress}.test.ts`.
- 효과: 화면 변화 없음(초급 10강 그대로), 전문가 숨김 확인.
- 테스트: 스키마 새 필드 기본값 통과, hidden 코스 사이트맵·llms·`/courses/expert` 제외, 파일명 규칙(코어/선택), slug 예약어, 옛 진도 JSON이 새 validator를 통과.

### C2. Facts 시스템 (C1 뒤, 병렬 가능)
- 파일(새): `content/facts/facts.json`(초기 항목 시드 일부), `src/lib/content/{facts,facts.schema}.ts`, `src/components/content/{Fact,FactStamp}.tsx`, `scripts/facts-report.mjs`, `tests/unit/facts.test.ts`, `package.json`(`facts:report`), `.github/workflows/ci.yml`(비차단 단계). 수정: `src/mdx-components.tsx`(1줄), `src/lib/content/quiz.server.ts`(`{{fact:}}` 치환은 C5와 겹침 → 치환 함수만 export하고 연결은 C5에서).
- 테스트: 없는 id 실패, L 참조 실패, H는 출처 2개, 90일 경고/150일 리포트 분류 순수 함수 단위 테스트(날짜 주입), `<Fact>` 렌더(서버 컴포넌트 렌더 테스트 + FactStamp).

### C3. 선호 저장소 + ToolTabs + ToolChooser (C1 뒤, 병렬 가능)
- 파일(새): `src/lib/prefs/*`, `src/components/content/{ToolTabs,ToolChooser}.tsx`(+테스트). 수정: `LessonTabs.tsx`(범용 prop만 소폭), `src/mdx-components.tsx`(등록), `/privacy` 문구.
- 테스트: 기본 탭 = 첫 탭(서버), 하이드레이션 뒤 `prefs.tool` 반영, 탭 변경이 prefs에 저장, `etc` 안내, 유료 배지 + `freeAlt` 없으면 렌더 에러, 키보드 이동(기존 LessonTabs 테스트 재사용).

### C4. 4칸 강의 레이아웃 v2 (C1 뒤; C2·C3 부품을 쓰지만 부품 없이도 동작)
- 파일: 새 `LessonSectionsV2.tsx`, `CheckRecord.tsx`, `SavePoint.tsx`, `Stuck.tsx`, `More.tsx`; 수정 `LessonView.tsx`, `LessonHeader.tsx`, `useLessonTracking.ts`, `[lesson]/page.tsx`, `[lesson]/all/page.tsx`, `src/lib/progress/{reducers,store}.ts`(`reduceSavePoint/Check`), `src/lib/content/schema.ts`의 `checkLessonSections(layout)`(C1에서 시그니처만 선반영), `src/mdx-components.tsx`(등록), `lesson-label.ts`.
- 효과: `layout: v2`로 표시한 샘플 강 1개(테스트용 fixture `tests/fixtures/content-v2/`)에서 동작. 기존 강은 classic.
- 테스트: v2 구획 검사(순서·카드 최소 구조), 탭 4개와 `#concept` 읽기 호환, `<More>` 열림(/all), `CheckRecord` 저장·복원, SavePoint, `LessonView.test`(새), 접근성 role.

### C5. 퀴즈 v2 (C1 뒤; C4와 `LessonView`의 `questions` 타입에서 맞닿음 — 타입은 C1이 선언하므로 병렬 가능)
- 파일: `schema.ts`(quiz 유니온), `src/lib/content/{index,quiz.server}.ts`, `src/app/api/quiz/grade/route.ts`, `quizClient.ts`, `QuizPanel.tsx`, `QuizResult.tsx`, `QuizOption.tsx`, `LessonCompleteModal.tsx`, `progress reducers`(`reduceSelfCheck` — C4와 같은 파일의 다른 함수, 충돌 시 기계적), `analytics.ts`.
- 테스트: `quiz.test.ts`·`grade-route.test.ts`(open·누락·`{{fact:}}` 치환·MAX_ANSWERS), `QuizResult.test`/`QuizPanel` 새 테스트, `reviewOf` 검증(content.test), 자가 채점 체크 저장.

### C6. 진도 호환 (C1, C4 뒤)
- 파일: `src/lib/progress/selectors.ts`, `src/components/learn/{course-progress.ts,useCourseProgress.ts,CourseRoadmap.tsx,ContinueBand.tsx,CourseCardProgress.tsx}`, `src/components/me/*`, 새 `CourseRevisionNotice.tsx`, `lesson-label.ts` 적용(번호 표시 전반), `[lesson]/_data.ts`(`mergedInto` 리다이렉트), `llms/urls/build-index`의 hidden·merged 제외.
- 테스트: §2-11 fixture 5종, 리다이렉트 URL, core/optional 분리 완료 판정, 사이드바 번호 표시.

### C7. 경험자 경로 + 안전 게이트 + 용어 사전 + 막힐 때 (C4 뒤)
- 파일(새): `src/app/courses/[course]/experienced/page.tsx`, `SafetyGateBanner.tsx`, `content/glossary.json`, `src/lib/content/glossary.ts`, `src/app/glossary/page.tsx`, `Term.tsx`; 수정 `CourseHero`, `urls.ts`, `build-index.ts`, `llms.txt/route.ts`.
- 테스트: 안전 카드 자동 수집, 카드 미완료 시 6강 버튼 비활성·완료 시 활성, 게이트 띠 표시 조건, glossary id 참조 검증, 사이트맵.

### C8. 레벨 진단 5문항 (C1, C3 뒤)
- 파일(새): `content/diagnostic/diagnostic.json`, `src/lib/content/diagnostic{.schema,.server}.ts`, `src/app/courses/diagnostic/page.tsx`, `DiagnosticForm.tsx`, `src/app/api/diagnostic/result/route.ts`, prefs `diagnostic`. 수정: 코스 목록·소개의 진입 링크.
- 테스트: 문항 구성 규칙(안전 문항 ≥ 1, 성과 ③④⑥), 안전 오답 시 mustSee, 점수 구간 → 시작 강, 라우트 요청 제한·형식, 불합격 문구 부재(문자열 금지 테스트).

### C9. SEO·llms·검색·계측 마무리 (C1·C2·C6 뒤)
- 파일: `jsonld.tsx`(workload), `search/mdx-text.ts` + `build-index.ts`, `llms.txt/route.ts`, `analytics.ts` 이벤트 연결, 해당 단위 테스트.

### C10. 초급 콘텐츠 이식 — 4개 PR (각각 C1~C7이 끝난 뒤 순차 또는 일부 병렬)
- **10a(파트 A, 1~5강)**: 새 1(`beginner-11`)·2(`beginner-02` 재작성)·3(안전 카드, 새 id)·4(안전 카드, 새 id)·5(새 id). 샘플 이미지/GIF 필요(`public/img/courses/…`). `facts.json` 초기 항목(도구 추천·학습 설정 위치·119 등). **e2e `learning.spec.ts` 1강 흐름을 새 1강으로 교체**.
- **10b(파트 B, 6~10강)**: 03+04→6(`beginner-03`, 04는 mergedInto), 05→7, 06→8, 07→9, 01→10 카드.
- **10c(파트 C·D 앞, 11~14강)**: 08→11, 새 12, 09→13, 새 14(안전 묶음).
- **10d(15~17강)**: 새 15·16, 10→17. 7일 과제 카드 분리, 결과물 모음.
- 각 PR: 작성한 강 모두 `lastVerified`=직접 실행한 날, 무료 계정 실행 확인, 퀴즈 3문항, 용어 약속(중급 용어 금지) 점검, `pnpm content:validate`.
- 이 4개는 **같은 폴더 `content/courses/beginner/`와 `course.json`을 건드리므로 서로 순차**(PR 간 파일 겹침은 course.json의 outline 줄뿐 — course.json을 강별로 수정하지 않고 C1에서 outline 17줄을 한 번에 넣어 두면 충돌이 없다).

### C11. 중급 / C12. 고급 / C13. 전문가 콘텐츠
- 중급 12강 + M1~M5, 고급 0~13 + E0~E4, 전문가 9강은 **각각 별도 폴더·course.json이라 병렬 가능**. 전부 `status: draft`(운영에서 비공개)로 쌓다가 코스 단위로 `course.json.status = open`으로 공개. 전문가는 `visibility: hidden`을 유지하고 TOP10 정독·법령 확인 선행 작업이 끝날 때까지 공개 금지.
- 고급: 샘플 응답·시트·오류를 심은 결과물, 선불 충전 표시, 무료 대체 필수(`freeAlternative` 테스트로 강제).
- 중급: 샘플 긴 글, 3회 기록표(`log3_submit`).

### 3-1. 병렬 가능 여부 표 (같은 파일 충돌 기준)

| 청크 | 선행 | 병렬 가능한 상대 | 겹치는 파일(있으면) |
|---|---|---|---|
| C1 | 없음 | 없음(맨 먼저, 단독) | 거의 모든 곳 |
| C2 Facts | C1 | C3, C4, C5, C6, C8 | `mdx-components.tsx` 1줄, `quiz.server.ts`(C5 후 연결) |
| C3 Prefs/ToolTabs | C1 | C2, C4, C5, C6 | `mdx-components.tsx` 1줄 |
| C4 레이아웃 v2 | C1 | C2, C3, C5, C6 | `mdx-components.tsx`, `progress/reducers.ts`(C5·C6와 다른 함수) |
| C5 퀴즈 v2 | C1 | C2, C3, C4, C6 | `schema.ts`(quiz 부분만), `progress/reducers.ts` |
| C6 진도 호환 | C1 | C2, C3, C5 (C4와는 `course-progress.ts`·`lesson-label.ts` 겹침 → C4 뒤 권장) | `LessonSidebar*`, `course-progress.ts` |
| C7 경험자/용어 | C4 | C8 | `urls.ts`, `build-index.ts` |
| C8 진단 | C1, C3 | C7 | `courses/page.tsx` 링크 한 줄 |
| C9 마무리 | C2, C6 | — | `jsonld.tsx`, `llms.txt/route.ts` |
| C10a~d 초급 콘텐츠 | C2~C7 | C11, C12, C13 | 서로 순차 |
| C11 중급 / C12 고급 / C13 전문가 | C1~C7 | 서로 병렬 가능 | 각자 폴더 |

`src/mdx-components.tsx`는 컴포넌트 등록 1줄씩이라 C2·C3·C4가 동시에 열리면 충돌이 나지만 해결은 기계적이다(알파벳 순 import로 충돌 최소화). **그래도 무리 없이 가려면 C1에서 `mdx-components.tsx`의 컴포넌트 맵을 `src/components/content/mdx-registry.ts`로 분리**하고 각 청크가 레지스트리에 자기 줄만 추가하게 한다(C1에 포함).

### 3-2. 병렬 에이전트 운용 제안
- 1단계 C1 단독(리뷰 후 병합) → 2단계 C2·C3·C4·C5를 서로 다른 worktree의 4개 Sonnet 에이전트로 병렬(각 청크의 "파일" 목록을 브리프에 고정, 목록 밖 파일 수정 금지) → 3단계 C6·C7·C8 → C9 → 초급 콘텐츠(10a~d)는 한 에이전트씩 순차, 중급·고급·전문가 원고는 병렬. 각 PR은 `pnpm check` + `pnpm content:validate`가 통과해야 하고, 강의 UI 변경 PR은 `pnpm test:e2e`를 로컬에서 돌린다.
- 병합마다 사용자 소유 규칙: PR 생성 시 Auto-fix 켜기(메모리), 보고는 한국어.

---

## 4. 위험과 결정 필요 사항

### 4-1. 결정이 필요한 것 (기본값 제안 포함)

| # | 결정 | 기본 제안 | 막히는 청크 |
|---|---|---|---|
| 1 | `courses.json`을 코스별 `course.json`으로 쪼갤까(병렬 작업·충돌 방지) | **쪼갠다** | C1 |
| 2 | 옛 강 id를 새 강에 배정하는 표(부록 A)를 확정할 것: 특히 `beginner-01 → 새 10강(카드)`, `beginner-02 → 새 2강`, `beginner-10 → 새 17강`. "이미 들은 강"의 의미가 바뀐다 | 부록 A대로 | C6, C10 |
| 3 | 기존 10강 수료자의 처리: 배지 유지 + 개편 안내 띠(§2-11) vs 배지 회수/재진행 | 배지 유지 + 안내 | C6 |
| 4 | 합쳐 사라지는 `role-and-purpose` URL: 영구 리다이렉트 vs 404 | 리다이렉트(검색 유입 보존) | C6 |
| 5 | 강 화면: 기존 탭 4개 유지 vs 한 화면 4칸 세로 배치. design §4는 "기본 열림"이라 써 있어 한 화면을 암시, 시니어에게는 한 화면이 단순할 수 있으나 탭 UI·추적·테스트가 이미 있음 | 탭 4개 + `<More>` 접기(탭 안은 모두 기본 열림), `/all`이 한 화면 보기 | C4 |
| 6 | "이미 써 봤어요" 안전 카드 강제 수준: 소프트 띠 vs 하드 차단(카드를 끝내야 다음 강 열림) | 소프트(진도는 로컬이라 하드는 우회 쉽고 경험자에게 적대적) | C7 |
| 7 | 서술형 퀴즈를 통과 조건에 넣을지: "한 번 확인했음"만 요구 vs 자가 체크 N개 이상 요구 | "확인했음"만(자가 채점 수는 기록만) | C5 |
| 8 | `<Fact>` 날짜 규칙(design §4 vs §7-3 불일치)과 낡음 표시를 클라이언트 섬으로 두는 방식(서버 시각 사용 회피) | §7-3 기준 + 클라이언트 섬 | C2 |
| 9 | 도구 선택 후보: ChatGPT·Claude·Gemini + "이미 쓰는 도구는 그대로"만, 국내 서비스·휴대폰 기본 AI는 보류(design 질문 8) | design 기본값 | C3, C10a |
| 10 | 선택값·진단 결과를 이 기기에만 저장(로컬 우선)하고 개인정보 처리방침에 한 줄 추가해도 되는가 | 예 | C3, C8 |
| 11 | 도구 추천 1개를 무엇으로 할지(Fact로 관리, 한국 요금제·결제 차이 영향) — 콘텐츠 사실 확정이 필요 | 오너가 지정 | C10a |
| 12 | 진단·경험자 페이지를 사이트맵·검색에 넣을지(`experienced`는 noindex 제안) | 진단만 색인 | C8 |
| 13 | 안전 카드 4강(사기 문자·전화)을 공공기관 안내 확보 전에 `draft`로 두고 3강만 먼저 공개할지(design 질문 9) | 확보 후 공개, 그 사이 4강 draft | C10a |
| 14 | 선택 트랙을 수료에 불포함하는 대신 "선택 모듈" 별 뱃지를 줄지(배지는 P1) | 배지 없음 | C6 |
| 15 | 7일 과제 카드·알림·공유 링크는 이번 범위 밖(P1)으로 확정 | 범위 밖 | — |

### 4-2. 위험

| 위험 | 영향 | 대응 |
|---|---|---|
| **TabId 변경이 저장값 전체를 날린다**(닫힌 validator) | 모든 기존 사용자 진도 소실 | 값 추가만, validator는 새 값을 먼저 배포(C1)하고 UI는 그 뒤(C4). C1 배포 후 새 UI 배포 전에 롤백이 필요해도 옛 코드는 `today`를 만나면 파싱 실패하므로 **C1과 C4 사이에 "새 탭 값 저장은 C4 이후"를 지킨다** |
| 진도 id 의미 변화(03→새 6강 등) | "이미 들었는데 미완료로 보임" 불만 | `legacyIds` 읽기 해석 + 개편 안내 띠. 저장값 이주 없음 |
| e2e·단위 테스트가 현 1강 문구에 직접 묶임 | 초급 PR마다 깨짐 | 10a에서 e2e를 **콘텐츠에 덜 의존하게**(첫 강 slug·문항 문구를 `tests/fixtures`의 고정 v2 샘플 강으로 분리, 실제 코스는 스모크만) |
| `cacheComponents` 프리렌더에서 현재 시각 사용 | 낡음 표시가 빌드를 깨뜨림 | 서버는 날짜 문자열만, 비교는 클라이언트(`FactStamp`). 구현 전에 Next 문서 확인 |
| `ensureStatic`/동적 세그먼트 충돌(`experienced`, `diagnostic`, `complete`, `all`) | 같은 이름 slug가 가려짐 | slug 예약어 테스트(C1) |
| MDX에서 `{ }`·JSX 부품 오타 | 빌드 실패 | `content.test.ts`의 MDX 컴파일 테스트 + v2 구획 검사. 부품 prop 필수값(`verified`, `freeAlt`)은 런타임 throw가 아니라 **빌드 시 테스트로 선행 검출**하도록 본문 정규식 검사 추가 |
| 52편(초급 17 + 중급 12+5 + 고급 14+5 + 전문가 9) 작성 부하와 팩 정정 선행 | 일정 지연 | 코스 단위 공개(draft→open), 초급부터. 팩 정정(facts.md §5 1~16)을 C10a 앞 선행 과제로 |
| 스크린샷/GIF 재촬영(초급 1·2·3강) 분기 비용 | 낡은 화면 | `Figure` 교체 가능 구조 유지, 이 3강만 예외로 이미지 필수(alt 필수 규칙 유지, 300KB·1600px 제한) |
| Fact 데이터 초기 입력 오류 | 잘못된 사실이 단일 출처에서 번짐 | 사람이 옮기고 H는 출처 2곳, L은 참조 금지(실패) |
| 수치(90/150일, 25분, 7분 카드)가 "제안값" | 운영 중 조정 필요 | `facts.json.policy`와 `content.test.ts` 상수로 한 곳에 모으고 문서에 "첫 분기 뒤 조정" 명시 |
| 새 코스 구조에서 JSON-LD `courseWorkload` 등 기존 SEO 회귀 | 검색 노출 변화 | `seo-jsonld.test.ts`·`sitemap.test.ts` 선갱신, 배포 후 Search Console 색인 확인(범위 밖 수동 점검) |
| 유료 필요 강의의 "무료 대체"가 형식뿐 | 무료 학습자 이탈 | `needsPaid != none` ⇒ `freeAlternative` 필수 + 대체 실습 존재를 작성 체크리스트에 |

### 4-3. 이번 계획에서 일부러 하지 않는 것
영상 제작, 내장 AI 채팅 샌드박스, 수료증, 2일·7일 자동 재출제, 알림, 공유 링크, 시니어 전용 모드, 서버 저장·로그인 연동은 design의 P1/P2이므로 제외했다. 링크 자동 검사는 구조만 남기고 후속으로 둔다.

---

## 부록 A. 초급 id 매핑 (기존 → 새)

규칙: **id·slug 유지, 파일명만 새 order로 `git mv`**. 새 강은 `beginner-11`부터.

| 기존 id / slug | 새 강 | 처리 | 비고 |
|---|---|---|---|
| beginner-01 `what-is-ai` | 10 카드 "AI는 어떻게 답을 만들까" | id·slug 유지, 재작성 | 새 5강("맡길 일 3칸")은 새 id |
| beginner-02 `first-chat` | 2 "첫 질문: 말로, 사진으로" | 유지, 재작성 | 새 1강(가입)·16강(요금)은 새 id. 02 완료자는 2강 완료로 보임 |
| (신규) | 1 도구 하나 고르고 가입 | `beginner-11` | `ToolChooser`, 저장 지점 |
| (신규) | 3 안전 카드①, 4 안전 카드② | `beginner-12`, `beginner-13` | `safetyCard: true` |
| (신규) | 5 맡길 일/확인할 일/내가 결정 | `beginner-14` | 누적 퀴즈 위치 |
| beginner-03 `be-specific` | 6 구체적으로, 목적과 함께 | 유지, 합쳐 재작성 | `legacyIds: [beginner-04]` |
| beginner-04 `role-and-purpose` | (6강에 흡수) | `mergedInto: be-specific`, 숨김, 영구 리다이렉트 | |
| beginner-05 `output-format` | 7 | 유지 | |
| beginner-06 `give-examples` | 8 | 유지, 확장 | |
| beginner-07 `refine-in-conversation` | 9 | 유지, 재작성(6~8 통합) | |
| beginner-08 `files-and-images` | 11 | 유지, 재작성 | |
| (신규) | 12 최신 정보는 검색했는지 확인 | `beginner-15` | |
| beginner-09 `hallucination-fact-check` | 13 틀린 답 가려내기 | 유지, 재작성 | 새 14강(안전 묶음)은 새 id |
| (신규) | 14 안전 묶음 | `beginner-16` | |
| (신규) | 15 넣으면 안 되는 정보, 16 내 요금·한도 | `beginner-17`, `beginner-18` | |
| beginner-10 `safe-use-next-steps` | 17 마무리 | 유지, 재작성 | 안전 설정·"넣으면 안 되는 3가지"는 3강으로 이동 |

(새 id 번호는 만든 순서대로 발급하고, 표시 순서는 `order`가 정한다. 위 순번은 예시이며 확정은 C10a 착수 시.)

## 부록 B. 청크 한눈에 보기

| 청크 | 요약 | 핵심 파일 |
|---|---|---|
| C1 | 스키마·전문가 숨김·course.json 분리·README v2 | `schema.ts`, `index.ts`, `content/courses/*/course.json`, `progress/{types,schema}.ts` |
| C2 | Facts 데이터·`<Fact>`·검사·리포트 | `content/facts/facts.json`, `facts*.ts`, `Fact.tsx`, `scripts/facts-report.mjs` |
| C3 | 선호 저장소·`ToolTabs`·`ToolChooser` | `src/lib/prefs/*`, `ToolTabs.tsx`, `ToolChooser.tsx` |
| C4 | 4칸 레이아웃 v2·확인 3분·저장 지점 | `LessonSectionsV2`, `LessonView`, `LessonHeader`, `[lesson]/page.tsx` |
| C5 | 서술형·자가 채점·복습·누적 퀴즈 | `schema.ts`, `quiz.server.ts`, `grade/route.ts`, `QuizPanel` |
| C6 | 진도 호환·번호 표시·개편 안내 | `selectors.ts`, `course-progress.ts`, `lesson-label.ts` |
| C7 | 이미 써 봤어요·안전 게이트·용어 사전·막힐 때 | `experienced/page.tsx`, `glossary*`, `SafetyGateBanner` |
| C8 | 레벨 진단 5문항 | `diagnostic.json`, `courses/diagnostic/page.tsx`, `api/diagnostic/result` |
| C9 | SEO·llms·검색·계측 마무리 | `jsonld.tsx`, `llms.txt/route.ts`, `search/mdx-text.ts`, `analytics.ts` |
| C10a~d | 초급 17강 이식(순차) + e2e 교체 | `content/courses/beginner/*`, `tests/e2e/learning.spec.ts` |
| C11/C12/C13 | 중급·고급·전문가 원고(병렬, draft 후 공개) | `content/courses/{intermediate,advanced,expert}/*` |

## 결정 기록 (2026-12-07, 오너: "기본값으로 진행")

1. courses.json → 코스별 course.json으로 분리
2. 옛 강 → 새 강 배정은 부록 A 표대로
3. 기존 10강 수료자: 배지 유지, 새 강만 이어 듣게 안내
4. 합쳐서 사라지는 강 주소: 영구 리다이렉트(308)
5. 강의 화면: 탭 4개(오늘 할 일·해 보기·확인 3분·퀴즈), 한 화면 보기는 /all
6. 경험자 경로 안전 카드: 소프트 안내 띠(차단 안 함)
7. 서술형 퀴즈 통과 조건: "한 번 확인했음"만
8. 확인일: design.md §7-3 기준(강의 lastVerified가 참조 Fact의 최신 확인일보다 오래되면 경고)
9. 1강 도구 후보: ChatGPT·Claude·Gemini + "이미 쓰는 도구는 그대로"
10. 선택값·진단 결과: 이 기기(localStorage)에만 저장, 개인정보 처리방침에 한 줄 추가
11. 1강 추천 도구: ChatGPT (Fact로 관리, 이유: 국내 사용자 최다, 무료 음성·사진 질문)
12. 색인: 진단 페이지만 sitemap·검색 포함, 경험자 페이지는 noindex
13. 초급 4강: 바로 작성(경찰·금감원 공식 안내 확보). "번호 가리고 붙여넣기"는 프롬핏 권고로 표기
14. 선택 트랙: 수료·배지에 포함하지 않음
15. 7일 과제 알림·공유 링크: 이번 범위 밖(P1)

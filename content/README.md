# 콘텐츠 작성 규격 v2

작성 AI·검수 AI·운영자가 같이 쓰는 규칙이다. 규격이 바뀌면 이 문서와 `src/lib/content/schema.ts`를 함께 고친다.
작성 후 반드시 `pnpm content:validate`를 실행한다(형식이 틀리면 빌드가 실패한다).

## 폴더와 파일 이름
| 종류 | 위치 | 파일 이름 |
| --- | --- | --- |
| 코스 | `content/courses/<코스>/course.json` | 코스마다 파일 하나(소개·성과·강의 목차). 코스 4개: beginner · intermediate · advanced · expert. 폴더 이름 = `slug` = `id` |
| 강의 | `content/courses/<코스>/<NN>-<slug>.mdx` | 코어 강: `beginner/03-be-specific.mdx` (NN = `order`, 두 자리) |
| 선택 트랙 강의 | `content/courses/<코스>/<코드>-<slug>.mdx` | 코드는 소문자. 예: `intermediate/m1-log-three.mdx` (`code: M1`, `track: optional`, `order: 101~`) |
| 가이드 | `content/guides/<묶음>/<slug>.mdx` | 묶음: chatgpt · claude · gemini · basics · etc |
| 템플릿 | `content/prompts/<slug>.mdx` | |

- slug는 영문 소문자·숫자·하이픈(kebab-case). **한 번 공개한 slug는 바꾸지 않는다.**
- 강의 slug로 `all` · `complete` · `experienced` · `diagnostic`은 쓸 수 없다(같은 이름의 주소가 강의를 가린다).
- `id`는 절대 바꾸지 않는다(진도 기록이 id에 묶인다).

## 공통 프런트매터
```yaml
id: beginner-03            # 불변 id
slug: be-specific
title: 좋은 질문의 기본: 구체적으로 묻기
description: 160자 이내 요약. 검색 결과와 미리보기에 쓰인다.
tools: [chatgpt]           # chatgpt | claude | gemini | etc
level: 초급                # 초급 | 중급 | 고급 | 전문가
lastVerified: 2026-10-20   # 직접 실행해 확인한 날짜
status: approved           # draft | review | approved (approved만 공개)
```

## 강의(lesson) 추가 필드
```yaml
course: beginner
order: 3
minutes: 9
outcomes: ["...", "..."]   # 이 강의에서 배우는 것 (2~4개)
videoId: ""                # 선택. 유튜브 영상 id
quiz:                      # classic 2~3문항, v2 3~5문항. 정답·해설은 서버에서만 읽는다
  - id: q1
    question: 질문
    options:
      - { id: a, text: 보기 }
      - { id: b, text: 보기 }
    answerId: b
    explanation: 왜 이게 정답인지 한두 문장
```
### 규격 v2에서 늘어난 선택 필드 (모두 기본값이 있어 안 써도 된다)
```yaml
layout: classic            # classic(기본) | v2. v2는 아래 "v2 구획"을 쓴다. 모든 강이 옮겨지면 제거 예정
track: core                # core(기본) | optional. optional은 수료에 포함되지 않고 order는 101부터
code: M1                   # 표시 번호("0", "M1", "E0"). 없으면 order를 쓴다
readMinutes: 5             # v2 필수. minutes = readMinutes + practiceMinutes
practiceMinutes: 10        # v2 필수. 실습이 있으면 minutes 25 이하
isCard: false              # 5~7분 카드(minutes 7 이하)
safetyCard: false          # 경험자 경로에서도 반드시 보여 주는 안전 카드
savePoints:                # 실습 중간 저장 지점 최대 4개
  - { id: after-signup, label: 가입까지 저장 }
needsPaid: none            # none | optional | required. none이 아니면 freeAlternative 필수
freeAlternative: ""        # 무료로 따라 하는 방법
prereq: []                 # 먼저 들어야 하는 강 id
legacyIds: []              # 이 강이 대신하는 옛 강 id(진도 호환)
mergedInto: ""             # 합쳐져 사라진 강이 가리키는 새 강 slug(옛 주소는 영구 리다이렉트)
lifeVersion: false         # 실습에 생활 버전이 있음
```
`id`는 절대 바꾸지 않는다. 강을 합치거나 쪼갤 때는 새 id를 만들고 `legacyIds`로 옛 진도를 잇는다.

### 강 번호 표시, 합치기·쪼개기 (legacyIds · mergedInto)
**번호 표시**: 화면의 강 번호는 `code ?? order`로 정해진다(`src/components/learn/lesson-label.ts`의 `lessonLabel`). 원고에서 "3강" 같은 번호를 본문에 박지 않는다(순서가 바뀌면 틀려진다).

| 프런트매터 | 화면 표시 |
| --- | --- |
| `order: 6` (코드 없음) | 6강 |
| `code: "0"` | 0번 카드 |
| `code: "12"` | 12강 |
| `track: optional`, `code: M1` | 선택 M1 |

- 선택 트랙(`track: optional`)은 수료·진행률·배지·"다음 강" 이동에 들어가지 않는다. 코스 소개와 강의 목록에서 "선택 모듈"로 따로 묶여 보인다.
- 코어 강의의 "다음 강"은 같은 트랙에서 order가 바로 다음인 공개 강의다(번호가 건너뛰어도 된다).

**진도 호환**: 진도는 이 브라우저의 `localStorage`에 강 `id`로 저장되어 있다. 저장값은 고쳐 쓰지 않고 **읽을 때만** 해석한다.
- 강을 새 id로 다시 쓰거나 합칠 때, 새 강의 `legacyIds`에 "이 강이 대신하는 옛 강 id"를 적는다. 새 강은 자기 id **또는** `legacyIds` 중 하나라도 끝냈으면 완료로 본다(시작만 했으면 "진행 중").
- 옛 id는 어느 강도 다시 쓰지 않는다. 같은 옛 id를 두 강이 이어받을 수 없고, 살아 있는 강의 id를 `legacyIds`에 넣을 수 없다(`pnpm content:validate`가 막는다).
- 수료 배지를 이미 받은 사람이 새 기준으로는 덜 끝낸 코스에는 "코스가 새로 개편됐어요" 안내 띠가 뜬다. 배지와 기록은 그대로 두고 새 강만 이어 듣게 안내한다. 새 강을 모두 끝내면 안내가 사라진다.

**합쳐서 사라지는 강(`mergedInto`)**: 옛 강의 파일은 지우지 않고 남긴다.
```yaml
id: beginner-04            # 옛 id는 그대로
slug: role-and-purpose     # 옛 slug도 그대로
mergedInto: be-specific    # 합쳐 들어간 새 강의 slug(같은 코스, 그 강도 합쳐진 강이 아니어야 한다)
```
- 합쳐진 강은 목차(outline)·목록·사이트맵·llms.txt·검색에 나오지 않는다. outline에 쓰지 않는다.
- 옛 주소(`/courses/<코스>/<옛 slug>`와 `/all`)는 새 강으로 **영구 이동(308)** 한다. 규칙은 빌드 때 `next.config.ts`가 `src/lib/content/merged-redirects.ts`로 만든다. 대상 slug가 없거나 그 대상도 합쳐진 강이면 빌드가 멈춘다.
- 새 강에는 `legacyIds: [옛 id]`를 적어 옛 진도를 잇는다.

### 퀴즈 문항 종류
`quiz[]`의 각 문항은 `type`으로 갈린다. `type`을 안 쓰면 객관식(`choice`)이다. 정답·해설·모범답안은 서버(채점 API)만 읽고, 화면에는 제출 뒤에만 내려간다.
```yaml
quiz:
  - id: q1                 # 재인: 배운 것을 알아보는 객관식
    question: 질문
    options:
      - { id: a, text: 보기 }
      - { id: b, text: 보기 }
    answerId: b
    explanation: "왜 이 보기가 끌리는지 한 문장, 그리고 정답 이유. 사실은 {{fact:emergency.119}}처럼 쓴다"
    reviewOf: beginner-03  # 선택: 앞 강의 내용을 다시 묻는 복습 문항
  - id: q3                 # 서술·수정형(v2 전용)
    type: open
    question: "다음 질문에서 빠진 요소 2개를 찾아 고쳐 쓰세요"
    choices:               # 선택, 최대 4개. "보기에서 골라도 돼요"용이고 정답은 없다
      - { id: a, text: 보기 }
    checks: ["목적이 들어갔다", "형식이 들어갔다"]   # 자가 점검 항목 2~3개(반드시 들어갈 요소)
    modelAnswers: ["모범답안 1", "모범답안 2"]        # 모범답안 2~4개(정답이 열린 문항)
```
- **classic 강은 객관식만 2~3문항**, v2 강은 3~5문항이고 객관식이 1개 이상이다. 권장 구성은 재인 1 · 적용 1 · 서술(`open`) 1이다.
- **서술·수정형**: 정오를 가리지 않는다. 학습자는 입력칸에 답(또는 말로 답)한 뒤 "내 답 확인하기"를 눌러 모범답안과 체크 항목을 보고 스스로 점검한다. 입력한 글은 저장·전송하지 않는다. 강의 완료 조건은 "객관식 전부 정답 + 서술형을 한 번 확인"이고, 체크한 개수는 기록만 한다.
- **복습 문항(`reviewOf`)**: 같은 코스의 **앞 order** 강의 id만 쓸 수 있다(자기 자신·뒤 강의·다른 코스 금지). 화면에 "복습 · N강에서" 꼬리표가 붙는다. 초급 5강부터 강마다 1개 이상, 누적 강(초급 5·10·15·17 등)은 5문항 중 3개 이상을 복습으로 쓴다.
- 문제·보기 문장에는 `{{fact:}}`를 쓸 수 없다(해설·모범답안·체크 항목에서만).
- 공통 안내 "틀려도 점수에 영향 없어요. 나에게 보여 주는 거울이에요"는 화면이 고정으로 붙인다(원고에 쓰지 않는다).
- 스스로 점검표(`<SelfCheck>`)는 본문 `<More>` 안의 화면용 체크일 뿐 저장하지 않는다. 서술형 퀴즈의 자가 점검(`checks`)만 개수가 진도에 기록된다.

### 코스 파일(course.json) 필드
`visibility: public`(기본) | `hidden`. **hidden 코스는 목록·사이트맵·llms.txt·검색·다음 코스 링크에서 빠지고 직접 주소도 404**다. hidden은 `status: coming-soon`과만 쓸 수 있다(공개하려면 `visibility`를 `public`으로 바꾸고 `status`를 `open`으로).
`outline` 항목에는 선택으로 `track` · `code` · `isCard` · `readMinutes` · `practiceMinutes`를 쓸 수 있다.

### 본문 구획
**classic**(기본)은 **탭 3개 구획**을 이 순서로 반드시 둔다. 퀴즈는 프런트매터로만 쓰고 4번째 탭으로 자동 표시된다.
```mdx
<Concept>
## 막연하게 물으면 막연한 답이 와요
...
</Concept>

<Example>
...
</Example>

<Practice>
...
</Practice>
```

**v2**(`layout: v2`)는 화면이 탭 4개(**오늘 할 일 · 해 보기 · 확인 3분 · 퀴즈**)로 나뉜다. 퀴즈는 프런트매터로만 쓴다. 본문은 `<Today>` → `<Practice>` → `<Check>`를 순서대로 한 번씩 두고(여는 태그에 속성을 쓰지 않는다), `<More>`·`<Stuck>`은 0~1회 쓴다. 카드(`isCard`)는 `<Today> <Practice> <Check>`만 쓴다.
```mdx
<Today>
1~2문장 상황과 완성 장면 1컷.

<More>
<Concept>
핵심 한 줄과 설명
</Concept>

<Example>
Before / After
</Example>

<SelfCheck items={["목적을 썼나요", "형식을 정했나요", "자료를 붙였나요"]} />
</More>
</Today>

<Practice>
<StuckLink />

1. 번호 단계와 `<PromptBlock>`

<SavePoint id="after-prompt" />

<Variant who="work">직장 버전</Variant>
<Variant who="life">생활 버전</Variant>

<Stuck>
자주 막히는 곳과 대처
</Stuck>
</Practice>

<Check>
확인할 것 1개를 구체적으로 적는다. 아래에 3줄 체크(해 봤어요 · 올려도 되는 자료 · 저장했어요)가 자동으로 붙는다.
</Check>
```
| 부품 | 쓰는 곳 | 설명 |
| --- | --- | --- |
| `<Today>` `<Practice>` `<Check>` | 최상위 | 필수 구획. 제목은 탭 이름(한 페이지 보기에서는 구획 제목)이 대신한다 |
| `<More>` | `<Today>` 안 | "더 보기" 접이식. `<Concept>`·`<Example>`·`<SelfCheck>`는 여기 안에서만 쓴다 |
| `<SelfCheck items={[…]} />` | `<More>` 안 | 점검표 3~5항목. 화면에서만 체크하고 저장하지 않는다 |
| `<StuckLink />` + `<Stuck>` | `<Practice>` | 둘은 함께 쓴다. 링크가 아래 "막힐 때" 상자로 안내한다 |
| `<SavePoint id="…" />` | `<Practice>` 안 | 프런트매터 `savePoints[].id`와 1:1. 누르면 이 기기에 저장된다 |
| `<Variant who="work|life">` | `<Practice>` 안 | 직장·생활 버전. `lifeVersion: true`이면 `who="life"`가 꼭 있어야 한다 |

옛 주소 `#concept`·`#example`로 들어와도 v2 강의는 "오늘 할 일" 탭을 열고 더 보기를 펼친다. 확인 3분 체크와 저장 지점은 강의 완료 조건이 아니다(기록만 한다).

## 사실(Fact): 가격·한도·메뉴 이름은 본문에 직접 쓰지 않는다
가격, 업로드 한도, 메뉴·버튼 이름, 개인정보·학습 정책, 전화번호, 추천 도구처럼 **바뀔 수 있는 사실은 한 곳(`content/facts/facts.json`)에만 적고** 본문은 불러 쓴다. 그래야 값이 바뀔 때 한 번만 고친다.

**본문에서 부르기**
```mdx
무료 계정은 하루에 <Fact id="claude.free.upload-limit" /> 올릴 수 있어요.
```
- `id`는 반드시 문자열로 직접 쓴다(`id={x}`·id 없는 태그는 빌드 검사가 막는다). 코드 펜스·인라인 코드 안의 예시는 참조로 세지 않는다.
- 값 뒤에 작은 확인일 배지가 자동으로 붙는다. 90일을 넘으면 "확인한 지 오래됐어요" 표시로 바뀐다(브라우저에서 계산). 같은 표 안에서 반복될 때만 `stamp={false}`로 배지를 끈다.
- 없는 id를 쓰면 빌드가 실패한다. 신뢰도 `L`인 Fact는 본문에서 쓸 수 없다(참조하면 실패).

**퀴즈 해설·모범답안에서 부르기**: `{{fact:emergency.119}}` 토큰을 쓰면 채점 응답이 나갈 때 값으로 바뀐다. 없는 id·`L`이면 검사에서 실패한다. 문제·보기에는 쓸 수 없다.

**`facts.json`에 항목 추가하기**
```jsonc
{
  "id": "claude.free.upload-limit",   // 영문 소문자·숫자·. - (도구.계정.항목 꼴 권장)
  "kind": "limit",                    // price|limit|menu|policy|feature|number|law|contact|recommendation|model-role
  "label": "Claude 무료 업로드 한도",   // 운영자용 이름(본문에 안 나온다)
  "value": "…",                       // 본문에 그대로 들어가는 문구. 모델 이름은 쓰지 않는다
  "tools": ["claude"],
  "sourceUrls": ["https://…", "https://…"],
  "verifiedAt": "2026-12-07",         // 공식 화면·문서로 확인한 날
  "confidence": "H",                  // H(출처 2곳 이상) | M(1곳 이상) | L(참조 금지)
  "owner": "haeseong",
  "note": "",                         // 유료 계정 화면을 봤으면(observedPlan: paid) 어느 계정이었는지 반드시 적는다
  "observedPlan": "free"              // 선택. 앱 화면을 직접 본 계정 종류. paid는 H가 될 수 없다
}
```
- 공식 페이지 **2곳 이상**으로 대조한 값만 `H`로 둔다. 확신이 없으면 `M`/`L`로 두고 본문에서 쓰지 않는다.
- 낡음 기준(`policy`): 90일 초과 = 본문 배지 경고, 150일 초과 = `pnpm facts:report` 목록에 오른다(빌드는 막지 않는다). 숫자는 `facts.json`의 `policy` 한 곳에서만 정한다.
- 강의 `lastVerified`가 참조한 Fact의 최신 `verifiedAt`보다 오래됐으면 경고가 나온다(실패는 아니다). Fact를 다시 확인했다면 강의를 다시 열어 보고 `lastVerified`도 올린다.
- 모델 이름(예: 특정 버전명)과 금액은 본문에 직접 쓰지 않는다. 불가피하면 역할로 말하거나("가장 빠른 모델") `kind: model-role` Fact로 둔다.
- 점검: `pnpm facts:report`(표), `pnpm facts:report -- --json`.

## 도구 탭(ToolTabs)과 도구 고르기(ToolChooser)
**`<ToolTabs>`**: 같은 단계를 ChatGPT·Claude·Gemini 화면별로 나눠 쓸 때 쓴다.
```mdx
<ToolTabs>
  <ToolTab tool="chatgpt" verified="2026-12-07">
    화면 클릭 순서…
  </ToolTab>
  <ToolTab tool="claude" verified="2026-12-07">
    …
  </ToolTab>
  <ToolTab tool="gemini" verified="2026-12-07" paid="required" freeAlt="무료로 하는 방법 한 줄">
    …
  </ToolTab>
</ToolTabs>
```
| 속성 | 설명 |
| --- | --- |
| `tool` | `chatgpt` · `claude` · `gemini`(필수, 같은 도구 두 번 금지) |
| `verified` | 그 화면을 직접 확인한 날 `YYYY-MM-DD`(필수, 탭마다 표시된다) |
| `paid="required"` | 이 탭을 따라 하려면 유료가 필요함. 쓰면 `freeAlt`(무료 대체 안내)가 **필수**다 |

- `<ToolTabs>` 안에는 `<ToolTab>`만 넣는다. 본문은 `<ToolTab>` 안에 쓴다.
- 기본으로 첫 탭이 열리고, 1강에서 고른 도구(이 기기에만 저장)가 있으면 그 탭이 열린다. 탭을 바꾸면 고른 도구도 바뀐다. "이미 쓰는 도구가 있어요"를 고른 사람에게는 "원리는 같아요. 화면 이름만 달라요" 안내가 위에 붙는다.
- 화면에 나오는 버튼·메뉴 이름은 본문에 직접 쓰지 말고 `<Fact>`로 부른다. 유료가 필요한 단계를 쓰면 탭 머리에 "유료 필요" 상자가 크게 나온다.
- 필수 속성을 빠뜨리면 MDX 컴파일/렌더에서 오류가 나 빌드가 실패한다.

**`<ToolChooser>`**: 초급 1강 맨 앞에서 한 번만 쓴다.
```mdx
<ToolChooser recommended="chatgpt">
  <Fact id="tool.recommended.reason" />
</ToolChooser>
```
- 큰 카드 3개(ChatGPT·Claude·Gemini)와 "이미 쓰는 도구가 있어요" 한 칸이 나온다. 고른 값은 이 기기에만 저장된다(개인정보처리방침에 안내).
- `recommended`와 이유 문구는 Fact(`tool.recommended`, `tool.recommended.reason`)와 같게 유지한다. 추천을 바꾸면 두 Fact와 `recommended`를 같이 고친다.

## 레벨 진단 (content/diagnostic/diagnostic.json)

`/courses/diagnostic`의 5문항과 추천 규칙이에요. 정답·점검 요소·규칙은 서버(`/api/diagnostic/result`)만 읽고 화면 번들에는 실리지 않아요.

- `questions`: 정확히 5개. 수행형(`type: open`) 1~2개, 나머지는 `type: choice`. 문항마다 `measures`(초급 성과 번호 `beginner-outcome-1`~`5`, `6a`, `6b`)와 `safety`를 적어요. **성과 ③④⑥을 묻는 문항이 각각 있어야 하고 모두 `safety: true`예요.**
- 수행형은 `checks`(글 속에 있어야 할 요소: `anyOf` 글자 또는 `patterns` 정규식)와 `passAt`(몇 개 이상 담으면 맞은 것으로 볼지), `modelAnswers`(모범답안 2개 이상)를 써요. 모범답안은 반드시 스스로 통과해야 해요(테스트가 확인).
- `rules`: 위에서부터 처음 맞는 `start`(추천 시작 강 id)가 쓰이고, 맞는 `mustSee`(점수와 상관없이 꼭 볼 강 id)는 모두 합쳐져요. 조건 `when`은 `score: [최소, 최대]`, `wrongSafety`, `openCorrect`. 어떤 정오 조합에서도 `start`가 정해져야 하고, `wrongSafety: true`인 `mustSee` 규칙이 있어야 해요.
- 강 id는 실제 강이어야 해요(새 강이 모두 들어온 뒤 테스트가 확인). 합격·불합격 같은 문구는 쓰지 않아요.
- 모델명·금액·메뉴 이름은 쓰지 않아요. 번호가 바뀌어도 되도록 해설에 "13강" 같은 번호를 직접 쓰지 않아요.

## 가이드(guide) 추가 필드
```yaml
category: 업무 활용
audience:
  who: 이런 분께
  prepare: 준비물
  time: 걸리는 시간
```
본문은 `## 1. 제목` 처럼 번호 붙은 H2로 나눈다(목차가 자동으로 만들어진다).
- 묶음 폴더 `basics`(화면 이름 "AI 기초")는 특정 도구가 아닌 글(프롬프트, 용어, 확장 기능, 비교, 안전)을 둔다. `tools`에는 글이 다루는 도구를 모두 적는다(예: `[chatgpt, claude, gemini]`).
- 도구 폴더(chatgpt · claude · gemini)의 글은 `tools`에 그 도구를 반드시 넣는다.
- 가이드는 웹 화면 기준으로 쓴다. 모바일 앱 설명은 넣지 않는다.

## 템플릿(prompt) 추가 필드
```yaml
category: 업무
template: |                # 프롬프트 원문. 빈칸은 {{key}}
  {{audience}}에게 보낼 메일을 써 줘.
variables:
  - { key: audience, label: 받는 사람, placeholder: 팀장님, required: true }
```
프롬프트 원문은 MDX 본문이 아니라 프런트매터 `template`에 쓴다(MDX에서 `{ }`는 코드로 읽히기 때문). variables의 key와 template의 `{{key}}`가 정확히 같아야 한다. 본문에는 언제 쓰는지, 쓰는 순서, 결과 예시를 쓴다.

## 본문에서 쓸 수 있는 부품
`PromptBlock` · `Callout` · `Figure` · `ChatDemo` / `Chat` · `Steps` / `Step` · `<mark>`(형광펜)
- 사실 불러오기: `Fact` (위 "사실(Fact)" 참고)
- 도구별 화면: `ToolTabs` / `ToolTab` · `ToolChooser` (위 "도구 탭" 참고)
- v2 강의 전용: `Today` · `Check` · `More` · `SelfCheck` · `Stuck` / `StuckLink` · `SavePoint` · `Variant` · `Term` (위 "본문 구획", 아래 "용어 사전" 참고)
- 이미지는 `public/img/<종류>/<slug>/파일.webp`에 두고 `<Figure src alt caption width height />`로만 넣는다. alt는 필수, 파일당 300KB·가로 1600px 이하.
- 빨간펜 손글씨는 쓰지 않는다(디자인 부품이 알아서 쓴다).

## 글쓰기 규칙 (AI 작성 가이드)
- 존댓말 "~요"체, 한 문장에 한 가지. 문단은 3줄 안팎.
- 하는 일을 그대로 말한다. "혁신적인", "~를 경험해 보세요" 같은 범용 문구 금지.
- 처음 나오는 용어는 바로 뒤 괄호로 풀이한다. 예: 환각(AI가 사실이 아닌 내용을 사실처럼 말하는 것)
- 따라 하기는 운영자가 직접 실행해 본 결과만 쓴다. 가격·한도·메뉴 이름은 공식 문서와 대조한다.
- 가격·한도·메뉴 이름·정책·모델 이름은 본문에 직접 쓰지 않고 `<Fact>`로 부른다. 새 사실은 먼저 `facts.json`에 등록한다.
- 무료 계정으로 직접 실행하고, PC와 폰 화면을 둘 다 확인한 뒤 쓴다. 유료가 필요하면 `needsPaid`와 무료 대체(`freeAlternative`)를 꼭 쓴다.
- 강 번호("3강에서 배운…")를 본문에 쓰지 않는다. 앞 강을 가리킬 때는 강 제목으로 말한다.

## 검수 체크리스트
- [ ] 프런트매터 형식 통과(`pnpm content:validate`)
- [ ] 따라 하기를 직접 실행했고 lastVerified가 그 날짜다
- [ ] 새로 쓴 사실은 `facts.json`에 등록했고, 공식 페이지 2곳 이상으로 대조했다(H)
- [ ] 본문에 가격·한도·메뉴 이름·모델 이름을 직접 쓰지 않았다(`<Fact>` 사용)
- [ ] 무료 계정으로 직접 실행했고 PC·폰 화면을 모두 확인했다
- [ ] 합치거나 새로 쓴 강은 `legacyIds`/`mergedInto`로 옛 진도·주소를 이었다
- [ ] 분기마다 `pnpm facts:report`로 150일 넘은 사실을 다시 확인했다
- [ ] 링크가 모두 열린다
- [ ] 퀴즈 정답이 하나뿐이고 해설이 정답 이유를 말한다
- [ ] 이미지 alt가 내용을 설명한다

## 커넥터 아이콘 출처

`public/img/connectors/<slug>.svg`는 각 회사 로고(상표)를 그대로 쓴 SVG예요. 바꿀 때도 아래 출처에서 받아요.

- svgl (MIT): https://github.com/pheralb/svgl `static/library/` 커밋 f9b726c
  - gmail, google-drive(drive), google-calendar, notion, slack, canva, figma, spotify, microsoft-365(microsoft-office), dropbox, atlassian, trello, github(github_light)
- Simple Icons (CC0): https://github.com/simple-icons/simple-icons 16.36.0
  - booking(bookingdotcom, 브랜드 색 #003A9A를 넣음)

로고는 각 회사의 상표예요. 서비스를 가리키는 용도로만 쓰고, 모양·색을 바꾸지 않아요.

## 용어 사전(`content/glossary.json`)과 `<Term>`
- 용어는 쉬운 말(`plain`)을 먼저, 전문 용어(`term`)를 뒤에 병기한다. 항목 = `{ id, plain, term, firstLesson, body }`, 파일 맨 위에 `lastVerified`. `firstLesson`은 처음 소개되는 강의 id(아직 원고가 없는 강도 코스 이름만 맞으면 미리 적을 수 있다. 최종 점검 때 `GLOSSARY_STRICT=1`로 실제 강의인지 확인한다).
- 본문에서는 강의마다 **처음 나올 때 한 번만** `<Term id="token">글자 조각</Term>`으로 감싼다(글을 생략하면 쉬운 말이 보인다). 같은 용어를 한 강 안에서 두 번 감싸거나 없는 id를 쓰면 테스트가 실패한다. `id`는 문자열로 직접 쓴다.
- 새 용어는 먼저 `glossary.json`에 등록한다. 풀이(`body`)에는 모델 이름·금액을 쓰지 않는다. `/glossary` 페이지가 모든 항목을 보여 준다.

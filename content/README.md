# 콘텐츠 작성 규격 v1

작성 AI·검수 AI·운영자가 같이 쓰는 규칙이다. 규격이 바뀌면 이 문서와 `src/lib/content/schema.ts`를 함께 고친다.
작성 후 반드시 `pnpm content:validate`를 실행한다(형식이 틀리면 빌드가 실패한다).

## 폴더와 파일 이름
| 종류 | 위치 | 파일 이름 |
| --- | --- | --- |
| 코스 목록 | `content/courses/courses.json` | 코스 3개(초급·중급·고급)의 소개·강의 목차 |
| 강의 | `content/courses/<코스>/<NN>-<slug>.mdx` | 예: `beginner/03-be-specific.mdx` |
| 가이드 | `content/guides/<묶음>/<slug>.mdx` | 묶음: chatgpt · claude · gemini · basics · etc |
| 템플릿 | `content/prompts/<slug>.mdx` | |

- slug는 영문 소문자·숫자·하이픈(kebab-case). **한 번 공개한 slug는 바꾸지 않는다.**
- `id`는 절대 바꾸지 않는다(진도 기록이 id에 묶인다).

## 공통 프런트매터
```yaml
id: beginner-03            # 불변 id
slug: be-specific
title: 좋은 질문의 기본: 구체적으로 묻기
description: 160자 이내 요약. 검색 결과와 미리보기에 쓰인다.
tools: [chatgpt]           # chatgpt | claude | gemini | etc
level: 초급                # 초급 | 중급 | 고급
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
quiz:                      # 2~3문항, 정답·해설은 서버에서만 읽는다
  - id: q1
    question: 질문
    options:
      - { id: a, text: 보기 }
      - { id: b, text: 보기 }
    answerId: b
    explanation: 왜 이게 정답인지 한두 문장
```
본문은 **탭 3개 구획**을 이 순서로 반드시 둔다. 퀴즈는 프런트매터로만 쓰고 4번째 탭으로 자동 표시된다.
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
- 이미지는 `public/img/<종류>/<slug>/파일.webp`에 두고 `<Figure src alt caption width height />`로만 넣는다. alt는 필수, 파일당 300KB·가로 1600px 이하.
- 빨간펜 손글씨는 쓰지 않는다(디자인 부품이 알아서 쓴다).

## 글쓰기 규칙 (AI 작성 가이드 v1)
- 존댓말 "~요"체, 한 문장에 한 가지. 문단은 3줄 안팎.
- 하는 일을 그대로 말한다. "혁신적인", "~를 경험해 보세요" 같은 범용 문구 금지.
- 처음 나오는 용어는 바로 뒤 괄호로 풀이한다. 예: 환각(AI가 사실이 아닌 내용을 사실처럼 말하는 것)
- 따라 하기는 운영자가 직접 실행해 본 결과만 쓴다. 가격·한도·메뉴 이름은 공식 문서와 대조한다.
- 출처가 필요한 수치는 본문에 출처를 적는다.

## 검수 체크리스트 v1
- [ ] 프런트매터 형식 통과(`pnpm content:validate`)
- [ ] 따라 하기를 직접 실행했고 lastVerified가 그 날짜다
- [ ] 사실·수치·가격 3곳 이상 공식 문서와 대조했다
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

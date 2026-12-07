# 중급(Intermediate) 단계 종합 분석 — 2026-12-07

범위: 수집 JSON 6종(중급 한국어 영상, 중급 해외 영상, 공식 코스·로드맵, 국내 플랫폼 강의, 블로그·가이드, 학습자 막힘·교수법)과 `facts.md`, 현재 `content/courses/courses.json`.
표기 규칙: 출처 주장 뒤 괄호에 URL을 적었다. 여러 영상에 걸친 "경향"은 해당 JSON 파일 경로를 적었다(개별 URL로 귀속할 수 없는 종합 판단이기 때문). 모델명·요금은 `facts.md` 신뢰도(H/M/L)를 따른다.

---

## 1. 소스 개요

### 1-1. 규모

| 구분 | 건수 |
|---|---|
| 6개 JSON의 항목 합계 | 219건 |
| 고유 URL(중복 제거) | 186건 |
| 한국어 / 해외(영어) | 95건 / 91건 |
| 정독(deep) / 훑어보기(skim) | 54건 / 132건 |
| 단계 태깅(고유 URL 기준) | 중급 80, 초급 68, 고급 19, 혼합 17, 전문가 2 |

- 중급으로 태깅된 소스가 가장 많다(80건). 중급 시장이 가장 붐빈다는 뜻이다.
- 정독은 약 29%뿐이다. 훑어보기 항목 다수는 제목·챕터·조회수·검색 요약 기반이며 본편을 보지 않았다(`intermediate-global-video.json`의 insights 마지막 항목, `learner-pain-pedagogy.json`의 note).
- 영상 다운로드와 프레임 단위 분석은 수행되지 않았다. 아래 "프레임에서 본 것"은 수집자가 화면 캡처·챕터 샘플링으로 확인한 지점만 쓴 것이며, 초 단위 분석이 아니다. 이 한계는 7절 이후에도 유효하다.
- 학습자 막힘 근거는 교육자의 글, 강의 수강평, 영상 설명이 중심이다. Reddit은 차단됐고 네이버 카페·디스코드 등 커뮤니티 원문은 거의 못 읽었다(`learner-pain-pedagogy.json` note).

### 1-2. 가장 유용한 소스 TOP 10

| # | 소스 | URL | 왜 유용한가 |
|---|---|---|---|
| 1 | Anthropic, Prompting 101 (영상, 24:52, 정독) | https://www.youtube.com/watch?v=ysPbXH0LpIE | 한 업무 시나리오(자동차보험 사고 서류)를 V1→V2→V3로 개선하는 표준형 수업. 구조, 구분자, 예시, 반복 개선을 한 번에 보여 준다. |
| 2 | Claude 프롬프팅 모범 사례 (공식 문서) | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices | 명확·직접, 이유 설명, 예시 3-5개, 긴 문서는 위/질문은 아래, "동료 테스트". 항상 최신 모델 기준으로 갱신되는 1차 출처. |
| 3 | Claude 프롬프트 엔지니어링 개요 (공식) | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview | "성공 기준과 평가 먼저, 프롬프트는 나중"이라는 순서. 루브릭 레슨의 근거. |
| 4 | Anthropic Academy: AI capabilities and limitations | https://academy.claude.com/courses/ai-capabilities-and-limitations | 환각·지시 무시를 4속성으로 설명하고 "진단 후 표적 수정"을 가르친다. 막힘 해소 방식의 모범. |
| 5 | Anthropic Academy: AI Fluency (4D) | https://academy.claude.com/courses/ai-fluency-framework-foundations | 위임·설명·분별·성실. 도구가 바뀌어도 유효한 상위 프레임. CC BY-NC-SA라 참조 쉬움. |
| 6 | 일잘러 장피엠, AI 활용 3단계 (영상, 15:05, 정독) | https://www.youtube.com/watch?v=wP48xJLWuB0 | 증강·자동화·조직화를 "레벨"이 아니라 "누가 주도하느냐"로 구분. 다음 단계로 넘어갈 신호를 제시. 13.5만 조회. |
| 7 | 그린코끼리 AI, 클로드 AI 업무 자동화 3단계 (영상, 11:21, 정독) | https://www.youtube.com/watch?v=hLNn4mDhR9c | "AI와 함께 업무를 쪼개고, 판단·책임만 사람이 갖는다"는 위임 기준. 비개발자에게 가장 이식 가능한 순서. |
| 8 | Jeff Su, Learn 80% of Claude in Under 20 Minutes (영상, 정독) | https://www.youtube.com/watch?v=z9rdrNrkvDY | 작업 중심 vs 결과 중심 프롬프트 대비, 삭제 전 확인 지침 먼저 넣기, playground 폴더로 범위 제한. 165만 조회. |
| 9 | 해피AI, 클로드 엑셀 업무자동화 (영상, 8:35, 정독) | https://www.youtube.com/watch?v=ZiYF5_gbIv4 | 검증을 마지막 필수 단계로 넣고 "AI 재확인이 모든 오류를 없애지는 않으니 원본과 대조"라고 한계를 명시한 드문 사례. |
| 10 | Jeff Su, Learn 80% of NotebookLM (영상, 정독) | https://www.youtube.com/watch?v=EOmgC3-hznM | "언제 쓰고 언제 안 쓰는가" 3조건, 인라인 인용 확인, 노트로 저장 안 하면 사라진다는 실수 포인트. 185만 조회. |

차점 후보: DeepLearning.AI Andrew Ng 프롬프팅 코스 목차(아첨·컨텍스트 관리 포함, 내용 미검증) https://www.youtube.com/results?search_query=Full+AI+Prompting+Course+with+Andrew+Ng , Google AI Professional Certificate(업무 흐름 순서) https://grow.google/ai-professional/ , "탐색→계획→구현→검증" 사이클을 명시한 인프런 HappyAI 강의 https://www.inflearn.com/course/mastering-practical-2 , roadmap.sh 프롬프트·컨텍스트 로드맵 https://roadmap.sh/prompt-engineering .

---

## 2. 주제 빈도표

집계 방식: 6개 JSON의 topics·structure·insights를 읽고 수작업으로 센 근사치다(±3). "정독 근거"는 그 주제를 정독 소스에서 실제로 확인했다는 뜻이다.

| 주제 | 다루는 소스 수(근사) | 대표 소스 URL | 정독 근거 |
|---|---|---|---|
| 프롬프트 구성요소(역할·맥락·형식·제약) | 약 34 | https://www.youtube.com/watch?v=Y6avWpky4Q8 , https://www.youtube.com/watch?v=_mRWHT502Ig , https://www.youtube.com/watch?v=bTi1HPSJiNA | 있음 |
| 반복 지시 저장(프로젝트·스킬·GPTs·Gems) | 약 30 | https://www.youtube.com/watch?v=GJ5jTgcbRHA , https://www.youtube.com/watch?v=hLNn4mDhR9c , https://academy.claude.com/courses/introduction-to-agent-skills | 있음(Claude 중심) |
| 파일 작업형 업무 자동화(엑셀·PPT·보고서·회의록) | 약 25 | https://www.youtube.com/watch?v=oYZl2zabPNQ , https://www.youtube.com/watch?v=ZiYF5_gbIv4 , https://www.youtube.com/watch?v=kmADXRnkdQg | 있음/일부 skim |
| 에이전트·Cowork·Claude Code로 확장 | 약 25 | https://www.youtube.com/watch?v=wP48xJLWuB0 , https://www.inflearn.com/course/claude-code-basic-ta , https://code.claude.com/docs/en/overview | 있음(고급 인접) |
| 검증·환각·출처 확인 | 약 14 | https://www.youtube.com/watch?v=ZiYF5_gbIv4 , https://www.youtube.com/watch?v=Y6avWpky4Q8 , https://academy.claude.com/courses/ai-capabilities-and-limitations | 있음 |
| NotebookLM(출처 기반 답변) | 약 15 | https://www.youtube.com/watch?v=EOmgC3-hznM , https://www.youtube.com/watch?v=qm4d7b3Nwbk | 있음(Jeff Su) |
| 딥리서치·웹 검색 | 약 8 | https://help.openai.com/en/articles/10500283-deep-research-in-chatgpt , https://blog.google/innovation-and-ai/models-and-research/google-labs/notebooklm-deep-research-file-types | 있음(공식 문서) |
| 단계적 사고·추론 모델(CoT, thinking) | 약 10 | https://www.youtube.com/watch?v=xCRvOUykOX0 , https://developers.openai.com/api/docs/guides/prompt-engineering | 있음 |
| 컨텍스트 관리·컨텍스트 엔지니어링 | 약 8 | https://roadmap.sh/prompt-engineering , https://www.anthropic.com/research/effective-context-engineering-for-ai-agents | 로드맵 위주 |
| 도구·모델 선택 | 약 8 | https://www.oneusefulthing.org/p/a-guide-to-which-ai-to-use-in-the , https://www.inflearn.com/course/ai-리터러시-저자직강-모든-직장인이 | 본문 일부 |
| 보안·개인정보·원본 보존 | 약 10 | https://www.youtube.com/watch?v=oYZl2zabPNQ , https://www.youtube.com/watch?v=z9rdrNrkvDY , https://invione.com/course/lifelong-education-voucher/1/000000007020 | 영상 2건 + 목차 |
| 예시 제공(few-shot) | 약 10 | https://www.youtube.com/watch?v=ysPbXH0LpIE , https://www.youtube.com/watch?v=pGByFXOtAh8 | 있음 |
| 프롬프트 분할·체이닝 | 약 8 | https://www.youtube.com/watch?v=bTi1HPSJiNA , https://www.anthropic.com/research/building-effective-agents | 있음(드묾) |
| 자기 교정·역질문·비교 후 선택 | 약 6 | https://www.youtube.com/watch?v=Y6avWpky4Q8 , https://www.youtube.com/watch?v=VpUnocey3oE | 홍아린 1건 정독 |
| 평가 기준·루브릭·아첨 방지 | 약 5 | https://www.youtube.com/results?search_query=Full+AI+Prompting+Course+with+Andrew+Ng , https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview | 목차·문서 |
| 데이터와 지시 분리(구분자·XML) | 약 6 | https://www.youtube.com/watch?v=ysPbXH0LpIE , https://github.com/anthropics/prompt-eng-interactive-tutorial | 있음 |
| 업무 분해·위임 판단(무엇을 맡길까) | 약 6 | https://www.youtube.com/watch?v=hLNn4mDhR9c , https://www.oneusefulthing.org/p/15-times-to-use-ai-and-5-not-to | 있음 |
| AI 문체 지우기·글 다듬기(humanize) | 거의 0~2 | Andrew Ng 코스 목차의 "글쓰기·편집" 챕터뿐 https://www.youtube.com/results?search_query=Full+AI+Prompting+Course+with+Andrew+Ng | 없음 |

핵심 관찰:
- 가장 흔한 주제는 프롬프트 구성요소지만, 가장 큰 수요 증가는 파일 작업형 자동화다. 조회수 상위 3개(48만, 33만, 32만)가 모두 파일 작업형 데모다(`intermediate-ko-video.json` insights).
- 검증·평가·아첨 방지·체이닝은 수요가 적고 공급도 적다. 8개 정독 영상 중 검증을 명시적으로 가르친 것은 2건뿐이다(같은 파일 insights).
- "AI 티 지우기"는 이번 수집에서 근거가 사실상 없다. 우리 코스의 10강이 근거 없이 서 있다는 뜻이므로 6절에서 다룬다.

### 2-1. 보통 가르치는 순서

한국 영상(`intermediate-ko-video.json` insights):
1. 프롬프트 요소 템플릿(역할/요청/형식/제약)
2. 업무 문서 사례(엑셀, PPT, 보고서, 회의록)
3. 스킬·프로젝트로 반복 작업 저장
4. 에이전트·자동화로 확장

해외 영상(`intermediate-global-video.json` insights):
1. 모델·도구 선택
2. 명확한 지시 + 맥락 + 예시
3. Projects/Custom GPT/Skills로 재사용
4. 딥리서치·NotebookLM으로 근거 기반 조사
5. 추론 모델·effort 이해

공식 코스:
- Google AI Professional Certificate: 기초 → 발산 → 리서치 → 글쓰기 → 콘텐츠 → 데이터 → 앱 제작, 마지막에 작업 체이닝 https://grow.google/ai-professional/
- Anthropic 튜토리얼: 구조 → 명확·직접 → 역할 → 데이터 분리 → 서식 → 단계적 사고 → 예시 → 환각 방지 → 복합 프롬프트, 부록에 체이닝 https://github.com/anthropics/prompt-eng-interactive-tutorial
- roadmap.sh: 프롬프트 → 컨텍스트 → 에이전트 → 평가 → 보안 https://roadmap.sh/prompt-engineering

차이점: 한국은 "문서 사례"가 먼저 오고 원리는 뒤에(또는 안) 온다. 인프런 1위권 강의는 프롬프트 엔지니어링을 맨 마지막 16분에 둔다 https://www.inflearn.com/course/ai-리터러시-저자직강-모든-직장인이 . 반면 해외 공식 코스는 원리와 평가를 앞에 둔다. 한국 수강평에서 "프롬프트를 어떻게 쓰는지 안 알려줘 10%도 이해 못 했다"는 불만이 나온 것은 결과물 데모 우선 구조의 부작용이다 https://www.inflearn.com/course/learn-claude-faster .

---

## 3. 잘 가르치는 방식

### 3-1. 기법과 소스 예시

1. 한 업무 시나리오를 끝까지 끌고 가며 V1→V2→V3로 개선한다.
   - Anthropic Prompting 101: 빈약한 V1이 스키 사고로 오해 → 과제·톤 맥락 추가(V2) → 변하지 않는 배경지식을 시스템 프롬프트로 → XML 구분자 → V3 결과 비교 https://www.youtube.com/watch?v=ysPbXH0LpIE
   - 커리어해커 알렉스: 여행 일정 하나로 기법을 누적 https://www.youtube.com/watch?v=pGByFXOtAh8
   - 그린코끼리 RTFC: 한 질문에 요소를 하나씩 쌓으며 답 변화를 비교 https://www.youtube.com/watch?v=_mRWHT502Ig
2. 좌우 before/after 비교 화면.
   - 장피엠: 헬스장 전단지, K푸드 유튜브, 김밥 일본 진출 기획서를 페르소나 유무로 좌우 비교 https://www.youtube.com/watch?v=bTi1HPSJiNA
   - 홍아린: Gemini 채팅에서 신사업 기획서 제목 3안을 나란히 보여 주고 "보이시죠?"로 확인 https://www.youtube.com/watch?v=Y6avWpky4Q8
3. 작업(task) 중심 vs 결과(outcome) 중심 프롬프트 대비.
   - Jeff Su: 작업 지시(무엇을 할지)와 결과 지시(어떤 상태가 되면 끝인지)를 대비. 데모 소재는 영수증 100장 → 엑셀 경비 정리 https://www.youtube.com/watch?v=z9rdrNrkvDY
4. 안전 습관을 맨 앞에 넣는다.
   - Jeff Su: 삭제·덮어쓰기 전 확인을 요구하는 지침과 playground 폴더 하나로 범위 제한부터 설정 https://www.youtube.com/watch?v=z9rdrNrkvDY
   - 공여사들: 원본은 두고 사본에 작업, 수동 승인 모드부터 시작 https://www.youtube.com/watch?v=oYZl2zabPNQ
5. "언제 쓰고 언제 쓰지 않는가" 기준 제시.
   - NotebookLM 3조건(환각 허용도 낮음, 흩어진 자료, 종합 산출물) https://www.youtube.com/watch?v=EOmgC3-hznM
   - Mollick의 "AI를 쓸 15가지 때, 쓰지 말 5가지" https://www.oneusefulthing.org/p/15-times-to-use-ai-and-5-not-to
6. 검증을 산출물로 만든다.
   - 해피AI: 원본·통합본·보고서의 숫자 대조 파일을 AI에게 생성시키고, "모르는 이유는 지어내지 말라"고 지시 https://www.youtube.com/watch?v=ZiYF5_gbIv4
   - HappyAI 강의: "탐색→계획→구현→검증" 사이클과 숫자 검산 단계 https://www.inflearn.com/course/mastering-practical-2
7. 업무 분해를 AI와 함께 한다.
   - 그린코끼리: 업무를 39단계로 분해 → 내 도구 기준 34단계로 정리 → 사람이 할 일 3개(판단·선택·책임)만 남김 → 스킬화 https://www.youtube.com/watch?v=hLNn4mDhR9c
8. 직접 해 보는 연습 구조.
   - Anthropic 튜토리얼: 챕터마다 레슨 + 연습문제 + 플레이그라운드 + 정답지, 난이도 3단계 표시 https://github.com/anthropics/prompt-eng-interactive-tutorial
   - Google Coach: 학습자가 쓴 프롬프트에 즉시 피드백을 주는 것이 가장 유용했다는 후기(423k 수강, 4.8) https://www.coursera.org/specializations/prompting-essentials-google
9. 첫 10분 안에 성공 경험을 준 뒤 환경 설계를 가르친다 https://fastcampus.co.kr/biz_online_claudecodebible . 5분 단위 마이크로 프로젝트 여러 개로 "내 업무와 맞는 하나가 걸리게" 한다 https://www.inflearn.com/course/mastering-practical-2
10. 비유로 설정 개념을 푼다. CLAUDE.md = 알림장/신입 온보딩 문서, 에이전트 = 직원 채용·교육, Cowork = AI 비서 채용 https://www.inflearn.com/course/claude-code-basic-ta , https://www.inflearn.com/course/temp_342295?cid=342298 , https://fastcampus.co.kr/b2g_mb_claudeorgauto . 종합 판단: `ko-platform-courses.json` insights.
11. 진단 절차를 가르친다. 이상한 출력을 4속성(다음 토큰 예측, 지식, 작업 기억, 조향성) 중 어디의 문제인지 분류하고 표적 수정 https://academy.claude.com/courses/ai-capabilities-and-limitations
12. 자기 진단 사다리: 단순 검색 → 상세 프롬프트 → 사내 데이터 → 도구 → 멀티에이전트 https://brunch.co.kr/@mobility/273

### 3-2. 영상 프레임에서 본 것

수집자가 확인한 지점만 적는다(전수 프레임 분석 아님).

| 영상 | 확인 지점 | 시사점 |
|---|---|---|
| Anthropic Prompting 101 https://www.youtube.com/watch?v=ysPbXH0LpIE | 0:00-12:00. 콘솔 워크벤치에 프롬프트 창과 응답 미리보기 병치, 스웨덴어 사고 서류(17개 체크박스)와 손그림 스케치, 10단계 프롬프트 구조 도표 | "프롬프트 창 + 결과" 병치가 이해를 돕는다. 실제 업무 서류 같은 지저분한 입력을 쓴다. |
| 장피엠 https://www.youtube.com/watch?v=wP48xJLWuB0 | 0:45 스튜디오 컷 + 자막, 4:10 로고 오버레이 + "(2) 자동화" 라벨, 10:20 Claude Code 화면 | 현재 단계를 자막 라벨로 계속 표시한다. 3단계 도식이 반복 노출된다. |
| 공여사들 https://www.youtube.com/watch?v=oYZl2zabPNQ | 3:20 입력창에 "바탕화면 정리해줘" 입력 + "1. 바탕화면 정리" 라벨, 7:50 왼쪽 채팅(표 결과) + 오른쪽 엑셀 미리보기 | 결과물 파일을 옆에 띄워 "AI가 만든 것"을 즉시 보여 준다. |
| 홍아린 https://www.youtube.com/watch?v=Y6avWpky4Q8 | 1:40 3안 비교 결과, 3:52 시장 규모를 출처 표(Gartner 등)로 제시한 답 | 출처를 표로 받게 하는 형식 지정이 곧 검증 준비다. |
| 그린코끼리 https://www.youtube.com/watch?v=hLNn4mDhR9c | 4:30 초록 하이라이트로 AI 위임 단계 표시, 8:20 새 대화에 주간 보고 요청 + 카톡 붙여넣기 | 위임 단계를 색으로 구분한다. 자동 연동 불가한 부분은 수동 붙여넣기로 솔직히 보여 줌. |
| 해피AI https://www.youtube.com/watch?v=ZiYF5_gbIv4 | 3:35 통합 파일에 집계 시트와 검증 시트 | 검증 시트가 눈에 보이는 산출물이다. |
| Anthropic Projects https://www.youtube.com/watch?v=GJ5jTgcbRHA | 약 3:10 Instructions 영역의 꽃집 브랜드 지침 + Files 패널의 + 메뉴(Upload/텍스트/GitHub/Drive) | 예시 지침을 실제로 보여 주지만 "좋은 지침/나쁜 지침" 비교는 없다. |

공통: 시연은 "입력 → 결과 → 결과 파일/표를 옆에 병치"의 3분할이고, 설명은 화면 위 자막 라벨로 현재 단계를 알려 준다. before/after는 좌우 분할로 보여 준다. 프롬핏의 스크린샷·표 기반 레슨은 이 3요소(입력, 결과, 라벨)를 한 장에 담으면 된다.

---

## 4. 학습자 막힘 지점과 오해

| # | 막힘 / 오해 | 근거 | 대응 아이디어 |
|---|---|---|---|
| 1 | 프롬프트를 어떻게 직접 쓰는지 모른다. 데모 따라 하기는 되는데 원리가 안 남는다 | 90분 결과물 데모 강의의 수강평 "프롬프트 쓰는 법을 안 알려줘 10%도 이해 못 함", 강사 답이 "대화 후 프롬프트로 만들어 달라 하라" https://www.inflearn.com/course/learn-claude-faster ; 종합: `ko-platform-courses.json` insights | 데모 뒤에 "내 업무에 맞게 바꾸는" 점검 질문과 빈칸 실습을 붙인다. |
| 2 | 설치·환경 장벽(터미널, Node.js, Git, 파이썬) | 비개발자 표방인데 터미널부터 시작하는 강의 https://fastcampus.co.kr/b2g_mb_claudeorgauto , 파이썬 환경 36분 https://www.inflearn.com/course/chatgpt-업무효율 , 반대로 "터미널 없이 앱 + 만화·비유"로 105 수강평 4.7 https://www.inflearn.com/course/claude-code-basic-ta | 중급은 웹/앱 채팅 안에서 끝나게 설계. 설치가 필요한 것은 고급으로. |
| 3 | 화면이 달라 따라가기 힘들다(최신성) | 수강평: Sonnet 3.7/3.6 화면이라 현재와 다름 https://www.inflearn.com/course/처음부터-차근차근-클로드ai-입문 ; 전면 리뉴얼한 강의는 4.8 유지 https://www.inflearn.com/course/ai-리터러시-저자직강-모든-직장인이 | 스크린샷은 교체 가능한 컴포넌트로 두고 개념을 앞에. |
| 4 | 사내 보안 프로그램에 막힌다, 사내 데이터를 올려도 되는지 모른다 | 댓글 질문이 반복(종합: `intermediate-ko-video.json` insights). 해피AI·그린코끼리 영상에는 개인정보·권한 위험 설명이 없다 https://www.youtube.com/watch?v=ZiYF5_gbIv4 , https://www.youtube.com/watch?v=hLNn4mDhR9c | 보안 레슨을 별도로 두기보다 파일을 올리는 모든 실습에 "올려도 되는 자료인가" 체크 단계를 넣는다(7-3절 4번). |
| 5 | 결과가 매번 들쭉날쭉하다 | 장피엠이 "비슷한 문제 반복, 결과 들쭉날쭉"을 다음 단계 신호로 제시 https://www.youtube.com/watch?v=wP48xJLWuB0 | 중급의 입구 문제로 삼아 1강 도입에 쓴다. |
| 6 | AI가 틀릴 때 "운이 나빴다"로 느낀다. 그럴듯한 가짜 인용 | Anthropic 한계 코스: 환각을 메커니즘으로 설명 https://academy.claude.com/courses/ai-capabilities-and-limitations ; 딥리서치 가짜 인용 주의 https://www.youtube.com/results?search_query=Andy+Stapleton+ChatGPT+Deep+Research | 진단 절차(어느 속성 문제인가 → 표적 수정)를 검증 레슨에 넣는다. |
| 7 | NotebookLM은 "환각 제로"라고 믿는다 | 제목에 "환각 제로" https://www.youtube.com/watch?v=X3yqhUhSr60 , https://www.youtube.com/watch?v=T49C_-HwqKA . 정확한 표현은 "출처에 근거해 답하지만 확인 필요". Jeff Su는 인용 클릭 확인을 가르침 https://www.youtube.com/watch?v=EOmgC3-hznM | 오해 교정 퀴즈 소재. |
| 8 | NotebookLM에서 채팅 결과를 노트로 저장하지 않아 사라진다 | https://www.youtube.com/watch?v=EOmgC3-hznM | 실습 체크리스트에 "저장" 포함. |
| 9 | Projects/GPTs/Skills/Gems 중복으로 헷갈린다. 프로젝트 안 채팅끼리는 맥락이 공유되지 않는다고 오해 | 중복: 종합 `intermediate-global-video.json` insights(추정 포함). 공식 영상은 지식 파일만 공유됨을 설명 https://www.youtube.com/watch?v=GJ5jTgcbRHA | 도구별 이름이 아니라 "지침 / 자료 / 절차" 3칸으로 가르친다(6절). |
| 10 | 모델을 어떻게 골라야 하고 추론 기능을 언제 켤지 모른다. 거의 모든 영상이 약하다 | https://www.youtube.com/watch?v=xCRvOUykOX0 은 "왜 정확한가"까지만. 종합: `intermediate-global-video.json` insights | 비교표 + 선택 플로차트. 모델명 대신 역할로 쓴다(facts.md 19번). |
| 11 | 검증이 마지막 한 차시로 밀린다 | 안전·검증이 후반 한 차시로 밀리는 경향 https://invione.com/course/lifelong-education-voucher/1/000000007020 , 대부분 뒤쪽(종합: `ko-platform-courses.json` insights). 실무 가이드마다 반복되는 함정이라 "모든 실습에 반복 단계로" https://wikidocs.net/blog/@openwiki/21863/ | 검증은 독립 레슨 + 모든 실습의 마지막 3분으로 이중 배치. |
| 12 | "공부만 하고 만들지 않는다" | 비개발자 4주 로드맵: 프로젝트 우선, 막히는 곳은 도메인 설정·실제 데이터·정답 판단 https://www.gpters.org/news/post/nondeveloper-ai-study-dont-rFK4hzaaGyDxrTC | 레슨마다 "내 업무 1개로 해 보기" 과제. |
| 13 | 빈 입력창 앞에서 무엇을 물을지 모른다 | Claude Academy는 역할 먼저 알려 주는 온보딩과 15분 업무 시나리오 https://academy.claude.com/collections/claude-for-you | 직무별 시작 질문 카드. |
| 14 | 구식 팁이 계속 퍼진다("너는 전문가야", "단계별로 생각해", 칭찬·압박) | 2023-24 영상에 많고 2026 영상은 비판 https://www.youtube.com/watch?v=pGByFXOtAh8 , https://www.youtube.com/watch?v=zs5_XRdcvbk | 5절 참고. 강의에 "예전 팁이 왜 약해졌나"를 짧게 넣는다. |

미확인 사항: 학습자 막힘의 1차 증거(커뮤니티 원문)는 거의 확보하지 못했다. 위 표의 1, 3, 4, 5, 7번은 수강평·영상 설명 기반이고 나머지는 교육자의 주장이다. 정량 근거가 필요하면 프롬핏 자체 퀴즈 오답률을 쓰는 것이 낫다.

---

## 5. 흔한 오류·낡은 정보

`facts.md`(2026-12-07 공식 페이지 직접 확인) 기준 교정. 모델·요금은 몇 주 단위로 바뀌므로 강의 본문에는 개념만 쓰는 원칙을 유지한다(facts.md 19번).

| # | 소스에서 본 주장 | 문제 | 교정 / 근거 |
|---|---|---|---|
| 1 | "ChatGPT는 추론 능력이 없다", "let's think step by step을 붙이면 좋다", 압박·칭찬 팁, "정확도 61→87%"(출처 논문 미표기) https://www.youtube.com/watch?v=pGByFXOtAh8 | 2023-12 영상. 추론 모델은 내부에서 사고하므로 효과가 작거나 불필요 | 추론 모델은 내부에서 계획하고 GPT 계열은 명시적 지시가 필요(OpenAI 문서) https://developers.openai.com/api/docs/guides/prompt-engineering . ChatGPT 무료도 어려운 질문엔 "Think" 선택 가능(facts.md 1절, 신뢰도 M). 단계 쪼개기가 더 많은 연산을 쓰게 하는 원리는 여전히 설명 가치가 있음 https://www.youtube.com/watch?v=xCRvOUykOX0 |
| 2 | 6요소 공식(Task/Context/Exemplars/Persona/Format/Tone)을 외우기 https://www.youtube.com/watch?v=jC4v5AS4RIM | 396만 조회지만 2023 영상 | 현행 Anthropic 문서는 "새 직원에게 설명하듯 이유와 맥락", "동료 테스트"를 권한다 https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices . 공식 암기보다 점검 질문 형태로. 역할(persona)은 공식 문서에 여전히 항목이 있으므로 "핵심은 아니지만 쓸 수 있는 도구"로 낮춰 가르친다. |
| 3 | GPT 만들기(Create vs Configure)를 중급 핵심으로 가르침 https://www.youtube.com/results?search_query=THE+APP+EXPERTS+How+to+Create+a+Custom+GPT+in+ChatGPT , https://invione.com/course/lifelong-education-voucher/1/000000007020 | 개인 계정에서는 새 GPT 만들기·게시 불가 | facts.md 4절: 기존 GPT 사용은 가능, 만들기는 Business/Enterprise/Edu만(H). 우리 courses.json 중급 설명과 8강 제목에도 같은 문제가 남아 있다. |
| 4 | Gemini Gems로 비서 만들기 https://www.inflearn.com/course/ai-cheat-key-gemini | 2026-11부터 개인 계정 Gem이 스킬로 자동 전환 | facts.md 4절(H). 강의에는 "스킬"로 쓴다. |
| 5 | Jeff Su: 채팅은 "파일 20개/30MB 제한" https://www.youtube.com/watch?v=z9rdrNrkvDY | 수집자 메모에 "수치는 시점 의존적이라 검증 필요"로 표기됨 | facts.md 3절: Claude는 채팅당 20개, 파일당 500MB, PDF 1000쪽. 30MB는 프로젝트 파일 개당 한도(H). |
| 6 | NotebookLM "환각 제로" https://www.youtube.com/watch?v=X3yqhUhSr60 | 과장 | 출처 기반이어도 요약·인용 오류 가능. 인용을 열어 원문 대조(Jeff Su) https://www.youtube.com/watch?v=EOmgC3-hznM |
| 7 | NotebookLM 이름·UI | 2026년 이후 Gemini Notebook으로 이름 변경, Deep Research 등 기능 확장(해당 영상 수집 메모에 Computerworld 편집자 주) https://www.youtube.com/watch?v=EOmgC3-hznM , https://blog.google/innovation-and-ai/models-and-research/google-labs/notebooklm-deep-research-file-types | facts.md 4절에도 Gemini 개인정보 허브에 "Notebooks" 항목(M). 강의에서는 이름을 병기하고 기능 설명 위주로. |
| 8 | "NotebookLM과 Gemini는 같은 모델이고 파인튜닝만 다르다" https://www.youtube.com/watch?v=EOmgC3-hznM | 단순화된 주장, 검증 안 됨 | 강의에 쓰지 않는다. |
| 9 | "Claude Code는 프로 요금제부터", "가장 높은 모델이 페이블" https://www.youtube.com/watch?v=oYZl2zabPNQ | 시점 의존. 대체로 현재와 방향은 일치 | facts.md 1절: Claude 무료 플랜에 Claude Code 없음(유료), 플래그십은 Fable 5.2, Fable은 Pro에서 사용 크레딧 결제(H). 금액·모델명은 고정하지 않는다. |
| 10 | "ChatGPT Work", "Skill 2.0", "Cowork" 기능 설명 https://www.youtube.com/watch?v=zoBq-W46Fz8 , https://www.youtube.com/watch?v=jv6eVs-sKyk , https://www.youtube.com/watch?v=qfVqIhkWL7A | 기능명·요금·플랜 조건이 빠르게 바뀜 | facts.md 4절·미확인 항목: ChatGPT Work, Cowork 등의 정의 문서 미확인(L). 중급 본문에서 이름·한도를 박지 않는다. |
| 11 | 도구가 "Bard" | 구글이 2024년 Gemini로 개편 https://dnublog.co.kr/2025/09/20/디지털배움터-디지털교육-교육과정과-신청방법-3분정리/ | 이름 교정. |
| 12 | 2024 이전 모델명·UI 기반 튜토리얼: Anthropic 튜토리얼은 Claude 3 Haiku 기준, Mollick 글의 GPT-5.2/Opus 4.6 | 현행은 Opus 5.5, Sonnet 5.5, Haiku 5.5 계열(facts.md 1절, H). 공식 튜토리얼 본문이 스스로 현행 모델과 다르다고 표기 https://github.com/anthropics/prompt-eng-interactive-tutorial , https://www.oneusefulthing.org/p/a-guide-to-which-ai-to-use-in-the | 개념만 인용, 모델명은 쓰지 않는다. |
| 13 | 과장 제목: "야근이 사라졌다", "10배", "99%가 모르는", "상위 0.1%" https://www.youtube.com/watch?v=d4pQ6pDsD1k , https://www.youtube.com/watch?v=DOlQv8Em9gE | 효과 근거 없음 | 효과를 수치로 쓰지 않는다. 우리가 측정하려면 전후 소요시간 기록(오픈위키 5단계 로드맵의 방식) https://wikidocs.net/blog/@openwiki/21863/ |
| 14 | 채용 통계(64%, 78%, 70%), 만족도 4.8, 참여자 8,000명 | 2차 인용·자기 보고 | 인용하지 않는다 https://wikidocs.net/blog/@openwiki/21863/ , https://www.gpters.org/news/post/nondeveloper-ai-study-dont-rFK4hzaaGyDxrTC |
| 15 | 결과 숫자를 AI가 재확인하면 충분하다는 암시(공여사들 영상은 SUMIF/COUNTIF 합계 확인에 그침) https://www.youtube.com/watch?v=oYZl2zabPNQ | 검증 약함 | 해피AI처럼 "AI 재확인으로도 오류는 남으니 중요 숫자는 원본과 직접 대조" https://www.youtube.com/watch?v=ZiYF5_gbIv4 |
| 16 | 파일 업로드 한도, 플랜 조건 | 도구별 상이 | facts.md 3절의 수치를 쓰되, 숫자가 바뀔 수 있음을 문서에 표시. ChatGPT Free는 하루 업로드 3개(H). 파일 폴더 에이전트 데모(공여사들, Jeff Su)는 유료 전제일 가능성이 높음 — 중급 학습자 다수가 무료 사용자라는 점과 충돌 |

---

## 6. 우리 현재 코스와 비교

현재 중급(`courses.json`, status coming-soon): 10강, 강당 10~12분, 총 약 104분.

| 현재 강의 | 소스 대비 평가 | 판단 |
|---|---|---|
| 1 재료와 지시 나누기 | 긴 문서는 위·질문은 아래, 구분자는 Anthropic 문서·튜토리얼이 다루지만 한국어 영상은 거의 없다 https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices , https://www.youtube.com/watch?v=ysPbXH0LpIE | 우리가 더 잘함(차별점). 유지. XML 용어는 쓰지 말고 "표시로 감싸기"로 |
| 2 프롬프트 뼈대 조립 | 가장 붐비는 주제(약 34건). 한국 영상과 중복. 공식 암기식은 낡음 | 유지하되 "공식 외우기"가 아니라 점검 질문·동료 테스트로 재설계. V1→V2→V3 한 시나리오로 |
| 3 체이닝 | 시중에 거의 없다(한국 영상은 "명령 1개, 쪼개기" 수준) https://www.youtube.com/watch?v=bTi1HPSJiNA | 우리가 더 잘함. 유지 |
| 4 스스로 검토하게 하기 | 홍아린이 "표시-이유-수정 전후"로 다룸 https://www.youtube.com/watch?v=Y6avWpky4Q8 | 유지. "고칠 점 개수·출구" 방식은 소스에 없는 우리의 장점이지만 효과 검증 필요 |
| 5 아첨 막기·루브릭 | 시중 한국 영상에 사실상 없음. Andrew Ng 코스 목차에 아첨 챕터 https://www.youtube.com/results?search_query=Full+AI+Prompting+Course+with+Andrew+Ng ; "평가 기준 먼저" https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview | 차별점. 유지하되 루브릭을 "성공 기준 먼저 정하기"로 1~2강에 당겨 쓴다 |
| 6 검증 요청 습관 | 정독 영상 중 2건뿐. 우리의 큰 차별점 | 유지. 단 독립 레슨 + 모든 실습의 끝 단계로 이중 배치 |
| 7 긴 대화와 맥락 관리 | 컨텍스트 관리는 roadmap.sh와 Andrew Ng 목차에 있음 https://roadmap.sh/prompt-engineering . 단 초급 7강이 이미 "긴 대화는 새 창으로 넘겨요"를 가르침 | 중복 위험. 초급의 "새 창으로 넘기기"와 구분되도록 "확정 사항 요약표, 지침/자료 분리, 메모리"로 심화하거나 8강에 흡수 |
| 8 나만의 GPTs·스킬·프로젝트 | 시장에서 가장 수요 큰 주제(약 30건). 하지만 GPTs 만들기는 개인 계정에서 불가(facts.md) | 1강으로는 부족. 2강(프로젝트·지침 / 스킬) 또는 도구 중립 개념 + 도구별 화면으로 확장. GPTs는 "남이 만든 GPT 쓰기"로만 |
| 9 도구마다 다르게 쓰기 | 추론 모델 켜고 끄는 법을 제대로 가르치는 영상이 없다(공급 공백) | 강점이 될 수 있음. 모델명 대신 역할(무료 기본/유료 상위/생각하기 옵션)로 |
| 10 AI 티 지우기 | 이번 수집에서 근거 소스가 사실상 없음. Andrew Ng 코스 목차의 글쓰기·편집 정도 | 근거 미확보. 유지 여부는 별도 조사 후. 당분간 "초안 → 편집 → 내 말투" 실습으로 2강 또는 마지막 선택 레슨으로 축소 |

### 6-1. 우리 코스에 없는 것(소스 대비 공백)

1. 맡길 일 고르기(업무 분해, 사람이 할 일 vs AI가 할 일). 그린코끼리의 "AI와 함께 쪼개기" https://www.youtube.com/watch?v=hLNn4mDhR9c , Mollick https://www.oneusefulthing.org/p/15-times-to-use-ai-and-5-not-to , AI Fluency의 Delegation https://academy.claude.com/courses/ai-fluency-framework-foundations 가 수렴. 도구 변화에 가장 강한 주제다. 신규 1강 권장(맨 앞).
2. 자료 조사: 웹 검색, 딥리서치, 내 자료 기반(NotebookLM). 약 20건에 달하지만 우리 코스에는 실습 소재 정도로만 있다. 핵심 규율은 "계획 검토 → 진행 중 개입 → 출처 링크로 검증"(OpenAI 도움말) https://help.openai.com/en/articles/10500283-deep-research-in-chatgpt 이고, facts.md 4절에서 ChatGPT 딥리서치는 H로 확인됨. 신규 1강 권장.
3. 파일을 다루는 업무 사례(엑셀 병합, 회의록 → 보고서). 조회수 상위가 모두 이 유형이다. 다만 에이전트형 도구(폴더 접근)는 유료·설치 전제라 고급 인접. 중급에서는 "채팅에 파일 올려 하는 버전"(facts.md 3절의 한도 기준)으로 다루고, 폴더 접근형은 맛보기 + 안전 습관(원본 보존, 범위 제한, 수동 승인)만 소개하는 선택 레슨을 둔다.
4. 직무별 실습 분기(기획·마케팅·CX·총무·인사·재무). 상위 판매 강의의 마지막 단계이고 우리 중급 설계에 그대로 적용 가능 https://fastcampus.co.kr/biz_online_chatgptwork . 종합: `ko-platform-courses.json` insights.
5. 검증을 반복 단계로 모든 실습에 삽입(현재는 6강 한 번).
6. 완주 장치: 배지·퀴즈(Claude Academy), 쇼앤픽스 주간 체크포인트(GPTers), 진도·읽는 시간 표시(Learn Prompting) https://learnprompting.org/docs/basics/introduction .

### 6-2. 우리가 더 잘하는 것

- 체이닝, 데이터/지시 분리, 아첨 방지, 검증, 자기 검토 출구 설계. 모두 시중 한국어 영상에는 드물고 공식 문서는 개발자 어투다.
- 레슨당 10~12분, 한 가지 기술. 상위 영상이 6~15분 단일 주제이고 30분 이상은 완주율이 낮을 것으로 보인다는 판단과 일치(`intermediate-ko-video.json` insights, 추정).
- 도구 이름보다 개념 우선. 최신성 불만이 가장 큰 시장에서 가장 유리한 설계다 https://www.inflearn.com/course/처음부터-차근차근-클로드ai-입문 .

### 6-3. 자를 것·바꿀 것

- "GPTs" 표기와 "나만의 GPT 만들기" 서술 삭제(facts.md 17번과 일치).
- 7강은 초급 7강과 중복되지 않게 재정의하거나 8강에 흡수.
- 10강은 근거 확보 전까지 필수에서 제외(선택).
- 프롬프트 공식 암기식 서술 제거.
- 모델명·요금 고정 서술 금지(facts.md 19번).
- 총 시간: 10강 × 10~12분은 적정. 신규 레슨 추가 시 12강 이내로 제한하고 합쳐도 되는 것을 합친다.

### 6-4. 제안 개정안(초안)

1. 맡길 일 고르기(업무 분해, 성공 기준 정하기) — 신규
2. 재료와 지시 나누기 — 유지(표시로 감싸기)
3. 프롬프트 점검 질문으로 조립하기(V1→V2→V3) — 개정
4. 큰 일은 단계로 나누기 — 유지
5. 스스로 검토하게 하기 — 유지
6. 아첨 막기와 평가 기준표 — 유지
7. 자료 조사하기(검색·딥리서치·내 자료 기반) — 신규, 출처 확인 실습 포함
8. 검증 요청 습관 — 유지(진단 절차 추가)
9. 한 번 가르치고 계속 쓰기: 프로젝트·지침·스킬 — 개정(GPTs 제외, 도구 중립)
10. 긴 대화와 맥락 관리 — 개정(8~9에 연결)
11. 도구와 생각하기 옵션 고르기 — 개정
12. 내 직무로 마무리 실습(분기) + 다음 단계 신호 — 신규(AI 티 지우기는 이 안의 선택 실습)

---

## 7. 이 단계 경계 제안

### 7-1. 별도 단계로 존재해야 하는가

예. 근거:
- 소스 대부분이 같은 사다리를 쓴다: 쓰는 법 → 반복 가능한 품질·재사용 → 자동화·에이전트. 장피엠(증강·자동화·조직화) https://www.youtube.com/watch?v=wP48xJLWuB0 , Jeff Su의 3레벨(모델 선택 → 프롬프트 프레임 → 재사용 시스템) https://www.youtube.com/results?search_query=Jeff+Su+How+I%27d+Learn+AI+From+Scratch+in+2026 , 브런치 5단계 https://brunch.co.kr/@mobility/273 , Anthropic 튜토리얼의 초급/중급/고급 https://github.com/anthropics/prompt-eng-interactive-tutorial , UNESCO의 이해·적용·창작 https://www.unesco.org/en/articles/ai-competency-framework-students 모두 "사용 → 응용 → 제작"으로 수렴한다.
- 다만 단계는 "우열"이 아니라 "문제 유형에 맞는 도구 선택"이라는 장피엠의 지적을 반영해, 다음 단계로 넘어갈 신호를 레슨에 명시한다(결과가 들쭉날쭉하다, 같은 일을 반복한다 등).
- 단점도 있다. 시장의 "중급" 라벨은 사실상 에이전트형 파일 작업이 되어 가고 있어(조회수 상위) 학습자 기대와 우리의 중급 정의가 어긋날 수 있다. 소개 문구에서 "채팅 안에서 일을 맡기는 법"이라고 정의하고 폴더 접근형은 고급이라고 안내해야 한다.

### 7-2. 경계

| 단계 | 한 줄 정의 | 이 단계에 속하는 것 |
|---|---|---|
| 초급 | 한 번의 대화로 쓸 만한 답을 받고 안전하게 쓴다 | 질문 구체화, 역할·형식·예시 기초, 대화로 다듬기, 파일·사진 업로드, 환각 인지와 기본 팩트체크, 개인정보 기본 |
| 중급 | 같은 품질을 반복해서 얻고, 근거를 확인하며, 재사용한다 (채팅·앱 안에서, 사람이 주도) | 맡길 일 고르기, 재료/지시 분리, 점검 질문 조립, 체이닝, 자기 검토, 평가 기준표·아첨 방지, 자료 조사·딥리서치·출처 확인, 검증 습관, 프로젝트·지침·스킬 재사용, 컨텍스트 관리, 모델·생각하기 옵션 선택 |
| 고급 | AI가 도구를 쓰고 스스로 여러 단계를 진행한다. 연결·자동화·제작 | API, 자동화 도구, MCP, 에이전트·서브에이전트, 폴더 접근형(Cowork/Code), 바이브코딩, 비용·보안 관리 |
| 전문가 | 만든 것을 평가·감시·거버넌스하는 단계(범위 밖: 별도 종합) | 평가셋, LLM-as-judge, 인젝션, 조직 설계(roadmap.sh 후반부) |

초급과의 경계에서 조심할 중복:
- 대화로 다듬기, 새 창으로 넘기기(초급 7강), 기본 팩트체크(초급 9강), 개인정보(초급 10강)는 초급에서 이미 다룬다. 중급은 "시스템화"(체크 단계, 템플릿, 평가 기준)로만 올라간다.
- 초급의 환각 레슨이 "인지"라면 중급 검증 레슨은 "절차와 산출물(대조표, 출처 표)"이다.

고급과의 경계에서 조심할 점:
- 해외 소스에서 중급으로 표시된 Skills·Cowork·Claude Code 영상 다수는 우리 기준 고급 또는 중급 후반 선택이다. 설치가 필요하거나 유료 전제이거나(facts.md 1절: Claude Code는 유료, Cowork 정의 문서는 미확인) 폴더 접근 권한을 줘야 하기 때문이다.
- 스킬은 중급에서 "내 지침을 파일로 저장해 두는 것" 수준까지, SKILL.md 작성과 서브에이전트는 고급으로 둔다. Anthropic Academy도 스킬 6레슨, 서브에이전트 4레슨을 별도 심화 코스로 둔다 https://academy.claude.com/courses/introduction-to-agent-skills , https://academy.claude.com/courses/introduction-to-subagents .

### 7-3. 학습 방식 제안(코스 목록 변경 포함)

1. 레슨 시작에 "내 업무 1개 고르기"를 둔다. 레슨마다 완성 산출물이 하나 남는다(Google 포트폴리오 방식 https://grow.google/ai-professional/ , GPTers 프로젝트 우선 https://www.gpters.org/news/post/nondeveloper-ai-study-dont-rFK4hzaaGyDxrTC ).
2. V1→V2→V3 한 시나리오를 레슨 안에서 끝까지(Anthropic 방식) https://www.youtube.com/watch?v=ysPbXH0LpIE .
3. 내 프롬프트에 대한 점검 체크리스트를 퀴즈 옆에 둔다(Google Coach의 가장 유용했다는 후기 https://www.coursera.org/specializations/prompting-essentials-google ). 자동 채점이 어렵다면 "내 프롬프트를 이 4문항으로 자가 점검"으로.
4. 모든 실습 마지막에 3분 검증 단계와 "올려도 되는 자료인가" 체크를 고정 포맷으로 둔다.
5. 도구 화면 의존 부분은 교체 가능한 컴포넌트로 분리하고 개념 글을 앞에 둔다. 소스 URL은 공식 문서(Anthropic/OpenAI/Google)를 1차, 영상은 보조로 쓴다(광고 포함 영상이 많다: Jeff Su, Futurepedia 등 https://www.youtube.com/watch?v=WSPChlfxJyA ).
6. 입구 진단: 배치 질문 3~5개로 초급/중급 선택(Claude Academy 배치 퀴즈 https://academy.claude.com/ ). 레슨에 난이도 라벨과 읽는 시간 표시(Learn Prompting https://learnprompting.org/docs/basics/introduction ).
7. 완주 장치: 주 1회 "만든 것 보여 주고 고치기" 체크포인트(GPTers). 유료 코호트는 완주 환급 구조로 완주율 문제를 푼다 https://www.venturesquare.net/1079158/ . 프롬핏은 배지·진도·알림 정도를 검토.
8. 직무별 마무리 분기(기획·마케팅·총무·인사·재무·CS).
9. 선택 레슨 풀 별도 운영: 폴더 접근형 맛보기, AI 티 지우기, NotebookLM 심화는 주기적으로 교체 가능한 "트렌드 모듈"로 분리하면 최신성 부담이 코어 레슨에 번지지 않는다.

### 7-4. 이번 조사로 못 채운 것(다음 라운드)

- 학습자 막힘의 커뮤니티 원문(네이버 카페, 디스코드, 오픈채팅, 리디트).
- 영상의 초 단위·프레임 단위 분석(실제로는 다운로드·프레임 분석이 수행되지 않았다).
- "AI 티 지우기"와 humanize 기법의 근거 수집.
- ChatGPT Work, Cowork, Skills의 공식 정의 문서(facts.md 미확인 항목).
- 프로젝트 안 채팅끼리 맥락 공유 여부 등 프로젝트 동작의 현행 확인(facts.md에 해당 항목 없음).
- 추론 모델을 언제 켜고 끄는지에 대한 공식 근거(비용/속도/정확도).

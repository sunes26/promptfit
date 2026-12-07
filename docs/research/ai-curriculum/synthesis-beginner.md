# 초급(beginner) 종합 분석 — 2026-12-07

대상: 프롬핏 초급 코스(비개발자, AI를 처음 쓰는 사람). 입력: 소스 6개 파일 + `facts.md` + `content/courses/courses.json`(현재 초급 10강 목차) + 초급 강의 본문 일부(01, 09, 10 확인).
표기 규칙: "깊이 읽음(deep)"과 "목록·메타만 봄(skim)"을 구분한다. skim 소스의 내용 평가는 제목·챕터·조회수 수준이라 추정이며, 이 문서에서는 그 사실을 같이 적었다.

---

## 1. 소스 개요

### 1-1. 규모

| 파일 | 건수 | 한국어 / 해외 | deep / skim |
|---|---|---|---|
| beginner-ko-video | 50 | 50 / 0 | 8 / 42 |
| beginner-global-video | 40 | 3(AI Master 한국어 더빙·제목) / 37 | 13 / 27 |
| official-courses-roadmaps | 41 | 2 / 39 | 18 / 23 |
| ko-platform-courses | 36 | 35 / 1 | 17 / 19 |
| blogs-guides | 36 | 8 / 28 | 11 / 25 |
| learner-pain-pedagogy | 17 | 6 / 11 | 6 / 11 |
| 합계 | 220 | 한국어 104 / 해외 116 | deep 73 / skim 147 |

- 레벨 태그(원본 `level`)는 초급이 가장 많고(약 139건), 중급·고급·전문가·mixed가 섞여 있다. 이 문서는 초급 + mixed + 인접(중급 초입) 소스를 모두 사용했다.
- 한계(원본 파일이 스스로 밝힌 것): 한국어 영상은 8편만 챕터·스크립트·프레임까지 읽었고 나머지는 검색 메타데이터 수준이다(https://www.youtube.com/watch?v=O6Lw_4Hh0mQ 등 8편). 학습자 고통 지점은 Reddit이 차단돼 커뮤니티 원문을 못 읽었고 교육자·강사의 시각에 기댄다(learner-pain-pedagogy.json 상단 note, https://www.gpters.org/news/post/nondeveloper-ai-study-dont-rFK4hzaaGyDxrTC 1건만 한국어 커뮤니티). 따라서 "학습자가 이렇게 막힌다"는 주장은 대부분 간접 증거다.
- 이 문서의 주제 빈도는 각 소스의 `topics`·`structure` 필드를 사람이 세어 본 값이며 ±2건의 오차가 있다.

### 1-2. 가장 쓸모 있는 소스 10개

| # | 소스 | URL | 왜 유용한가 |
|---|---|---|---|
| 1 | Anthropic, AI capabilities and limitations(13레슨 3.5h) | https://academy.claude.com/courses/ai-capabilities-and-limitations | 환각·지시 무시를 "다음 토큰 예측 / 지식 / 작업 기억 / 조향성" 4속성으로 설명하고, 이상한 출력을 분류해 표적 수정하는 진단 절차까지 가르친다. 초급 09강(환각)의 이론적 뒷받침. |
| 2 | Anthropic, AI Fluency 4D(14레슨, 영상 2B) | https://academy.claude.com/courses/ai-fluency-framework-foundations , https://www.youtube.com/watch?v=W4Ua6XFfX9w | 위임·설명·분별·신중이라는 도구 불문 프레임. 프롬프트 요령을 넘어 "무엇을 맡길지, 결과를 어떻게 판단할지"까지 포함. CC BY-NC-SA라 개념 참고만 가능. |
| 3 | Anthropic, Claude 101(13레슨 2.5h) | https://academy.claude.com/courses/claude-101 | 비개발자가 첫 대화 → 프롬프트 → 프로젝트 → 아티팩트 → 커넥터까지 가는 공식 순서. "일의 모양 3가지" 프레임. |
| 4 | Google Prompting Essentials / AI Essentials(Coursera) | https://www.coursera.org/specializations/prompting-essentials-google , https://www.coursera.org/specializations/ai-essentials-google | 수강생 42만·212만, 평점 4.8. 리뷰어가 가장 도움된 것으로 꼽은 것이 "Coach의 즉각 피드백". 이해→도구→프롬프팅→책임→지속 순서. |
| 5 | Google AI Professional Certificate | https://grow.google/ai-professional/ | 발산→정리→리서치→글쓰기→콘텐츠→데이터→앱→체이닝의 "업무 흐름 순서"와 20+ 실습, 근거 대조 검증을 리서치에 포함. |
| 6 | DeepLearning.AI 풀 프롬프팅 코스(Andrew Ng, 2026-05, 2:28:47) | https://www.youtube.com/watch?v=8ib4Qnh2HFE | 능력과 한계 → 사전학습 지식 → 웹 검색 → 신뢰 가능한 검색·딥리서치 → 에이전틱 AI 순서. 환각 방지를 앞쪽에 둔다. |
| 7 | 3Blue1Brown, LLM 8분(894만뷰) | https://www.youtube.com/watch?v=LPZh9BOjkQs | "챗봇 = 대본 이어쓰기, LLM = 다음 단어 확률 예측"을 8분에 심는 정확도 높은 개념 영상. 한국어 자막 있음. |
| 8 | 그린코끼리 AI, 클로드 초보자 가이드 2026(27분, 57만뷰, deep) | https://www.youtube.com/watch?v=O6Lw_4Hh0mQ | 웹검색 vs 확장 사고 vs 리서치를 한 줄씩 구분하고, 아티팩트는 "설명이 필요한가 vs 결과물이 필요한가"라는 선택 기준으로 가르침. 챕터 8개. |
| 9 | 홍아린 AI, 프롬프트 작성법 9가지(deep) | https://www.youtube.com/watch?v=Y6avWpky4Q8 | Before/After 비교, "AI가 먼저 질문하게 하기", 환각 방지 문장(기한 제한·교차 검증·모르면 모른다고)을 구체 문장으로 제시. 단 제목은 과장. |
| 10 | 위키독스 ChatGPT 마스터 클래스 / 코딩 없이 배우는 프롬프트 엔지니어링 | https://wikidocs.net/377117 , https://wikidocs.net/book/17625 | 무료 한국어. 작동 원리를 초반에, 결과 검증·보안 점검을 리서치 장에 붙임. 17625는 "같은 질문 다른 결과" 실험 챕터와 실패 체크리스트(7장)가 있음. |

차점: 인프런 김용성 올인원(https://www.inflearn.com/course/ai-리터러시-저자직강-모든-직장인이, 평점 4.8·수강평 303, 도구 선택 기준 교육), 강슬기 클로드 코드 비개발자(https://www.inflearn.com/course/claude-code-basic-ta, 수강평 105·터미널 없이 앱 기반·비유), Kevin Stratvert ChatGPT 입문(https://www.youtube.com/watch?v=poM2n8fBcag, 업무 결과물 중심).

---

## 2. 주제 빈도표와 가르치는 순서

### 2-1. 주제 빈도(초급·mixed·인접 소스 기준, 수작업 집계, 약 N건)

| 주제 | 약 건수 | 대표 소스(URL) | 비고 |
|---|---|---|---|
| 프롬프트 기본기(구체성·맥락·형식·예시·역할) | 25 | https://www.youtube.com/watch?v=Y6avWpky4Q8 , https://www.youtube.com/watch?v=jC4v5AS4RIM , https://wikidocs.net/book/17625 , https://github.com/anthropics/prompt-eng-interactive-tutorial | 가장 흔함. 공식(Task/Context/Persona/Format…) 암기형이 다수 |
| 가입·화면 구성·첫 대화 | 18 | https://www.youtube.com/watch?v=JHYnBCqL-Dc , https://www.youtube.com/watch?v=EBqnrmnp_i8 , https://www.youtube.com/watch?v=poM2n8fBcag | 한국어 영상의 표준 시작점 |
| 업무 산출물(이메일·요약·보고서·번역·글쓰기) | 20 | https://www.youtube.com/watch?v=poM2n8fBcag , https://www.inflearn.com/course/learn-claude-faster | 거의 모든 입문 영상·강의가 포함 |
| 환각·검증·한계 | 12 | https://academy.claude.com/courses/ai-capabilities-and-limitations , https://www.youtube.com/watch?v=8ib4Qnh2HFE , https://www.youtube.com/watch?v=UiaRiJiZREA , https://www.youtube.com/watch?v=t4FIMh_LNcg | 일반 영상에서는 드묾(나도코딩은 번역 결과를 "믿겠다"며 넘김, https://www.youtube.com/watch?v=JHYnBCqL-Dc) |
| LLM 원리(다음 단어 예측·학습·한계) | 11 | https://www.youtube.com/watch?v=LPZh9BOjkQs , https://www.youtube.com/watch?v=zjkBMFhNj_g , https://www.youtube.com/watch?v=3dEzMRL5VMk | 길이가 7분~3.5시간까지 천차만별 |
| 프로젝트·메모리·맥락 유지·지침 | 10 | https://www.youtube.com/watch?v=O6Lw_4Hh0mQ , https://www.youtube.com/watch?v=vsw3OSVBSm0 , https://www.youtube.com/watch?v=p3840QxlYzc | 2025~2026 영상에서 급증 |
| 책임·안전·개인정보·저작권 | 10 | https://www.coursera.org/specializations/ai-essentials-google (강좌4) , https://github.com/microsoft/generative-ai-for-beginners (03강) , https://invione.com/course/lifelong-education-voucher/1/000000007020 (14차시) , https://www.inflearn.com/course/ai-리터러시-생성형ai-기초지식 | 대부분 뒤쪽 한 차시로 밀려 있음 |
| 웹검색·딥리서치·NotebookLM | 9 | https://www.youtube.com/watch?v=8ib4Qnh2HFE , https://www.youtube.com/watch?v=uSVBfyHBiDU , https://www.youtube.com/watch?v=O6Lw_4Hh0mQ | |
| 에이전트·자동화가 초급에 침투 | 10 | https://www.youtube.com/watch?v=wP48xJLWuB0 , https://www.youtube.com/watch?v=KmcTu2EigTs , https://www.youtube.com/watch?v=Y3Xz4C3kgBA , https://www.inflearn.com/course/temp_342295?cid=342298 | 초급에 두는 것이 적절한지는 7절에서 논의 |
| 도구 비교·선택(ChatGPT/Claude/Gemini) | 8 | https://www.inflearn.com/course/ai-리터러시-저자직강-모든-직장인이 , https://www.oneusefulthing.org/p/a-guide-to-which-ai-to-use-in-the | 단일 도구 강의보다 비교 강의의 수요 확인(Claude 입문 영상 조회수 99만~177만, https://www.youtube.com/watch?v=r2vYObllqJU , https://www.youtube.com/watch?v=WSPChlfxJyA) |
| 무료/유료·요금제·한도 | 7 | https://www.youtube.com/watch?v=EBqnrmnp_i8 , https://www.youtube.com/watch?v=vsw3OSVBSm0 | 가장 빨리 낡는 주제 |
| 파일·이미지 업로드 | 8 | https://www.youtube.com/watch?v=poM2n8fBcag , https://www.youtube.com/watch?v=Y6avWpky4Q8 | |
| 이미지·멀티미디어 생성 | 7 | https://www.youtube.com/watch?v=EBqnrmnp_i8 , https://grow.google/ai-professional/ | |
| Claude 확장 기능(아티팩트·커넥터·스킬) | 7 | https://www.youtube.com/watch?v=O6Lw_4Hh0mQ , https://www.youtube.com/watch?v=vsw3OSVBSm0 | 초급 후반부로 보이나 영상들은 초급에 포함 |
| 동기부여("왜 배워야 하나") | 3 | https://www.youtube.com/watch?v=AHlWV-nI9yo | 실습이 늦게 나옴 |
| 시니어·초고령층 눈높이 | 4 | https://www.youtube.com/watch?v=S5CjDAvcCFE (조회 120만) , https://www.youtube.com/watch?v=UYVx5amchUA , https://dnublog.co.kr/2025/09/20/디지털배움터-디지털교육-교육과정과-신청방법-3분정리/ | 조회수 상위권이 시니어 대상이라는 점이 시사적 |

### 2-2. 흔한 가르침 순서(4가지 유형)

1. 한국어 영상 표준(기능 나열형): 가입 → 화면 구성 → 질문하기 → 번역·요약·글쓰기 → 무료/유료 비교 → 프로젝트·GPTs(beginner-ko-video.json insights 1번; 예: https://www.youtube.com/watch?v=JHYnBCqL-Dc 14챕터, https://www.youtube.com/watch?v=EBqnrmnp_i8).
2. 해외 공식·대학형(이해 먼저): AI 이해 → 도구로 생산성 → 프롬프팅 → 책임 있는 사용 → 계속 학습(Google AI Essentials, https://www.coursera.org/specializations/ai-essentials-google). Andrew Ng 2026 코스는 능력·한계 → 지식 출처 → 웹 검색 → 딥리서치 → 에이전트(https://www.youtube.com/watch?v=8ib4Qnh2HFE). Microsoft는 책임 있는 사용을 3번째, 프롬프트를 4~5번째에 배치(https://github.com/microsoft/generative-ai-for-beginners).
3. 국내 유료 강의: "결과물 데모형"(PPT·상세페이지·회의록 완성을 보여 주고 프롬프트를 노션으로 제공, https://www.inflearn.com/course/learn-claude-faster)과 "도구별 투어형"(ChatGPT → Claude → Gemini → NotebookLM → 프롬프트는 맨 끝 16분, https://www.inflearn.com/course/ai-리터러시-저자직강-모든-직장인이). 프롬프트의 위치가 갈린다(마빈ai는 앞쪽, 김용성은 맨 끝, ko-platform-courses.json insights 3번).
4. 로드맵·블로그: 습관화(2~4주, 하루 5회 이상) → 프롬프트 설계 → 검증 → 자동화 → 도메인 결합 → 증명(https://wikidocs.net/blog/@openwiki/21863/). tilnote는 목표 설정 → 개념 → 도구 → 데이터 감각 → 책임 사용 → 자동화(https://tilnote.io/pages/6a0a78c3215f88a030c328c9.md). 거의 모든 2026 로드맵이 "도구 목록이 아니라 목표·경로를 먼저, 비개발자는 파이썬부터 하지 말 것"에 수렴(blogs-guides.json insights 1번, https://www.gpters.org/news/post/nondeveloper-ai-study-dont-rFK4hzaaGyDxrTC).

관찰: "이론(원리) 먼저" 대 "실습 먼저"는 갈리지만, 조회수가 높은 한국어 영상일수록 가입에서 첫 질문까지 3분 안에 도달한다(beginner-ko-video.json insights 11번). 해외 공식 코스는 한계·책임을 앞이나 중간에 둔다(beginner-global-video.json insights 4번).

---

## 3. 잘 가르치는 방식

각 항목은 근거 소스를 붙였다. "프레임에서 확인"은 영상 키프레임 샘플에서 직접 본 장면이다. 키프레임을 읽은 영상은 소수(약 10편)이므로 일반화는 조심해야 한다.

1. 한 줄 정의 + 선택 기준으로 헷갈리는 3종을 가른다. 그린코끼리는 웹검색 = 최신 정보, 확장 사고 = 깊은 추론, 리서치 = 둘을 합친 보고서로 구분하고, 아티팩트는 "설명이 필요한가 vs 결과물이 필요한가"로 고르게 한다(https://www.youtube.com/watch?v=O6Lw_4Hh0mQ). 프레임에서 확인: 7:00 비교표 화면, 15:00 아티팩트 앱을 채팅 옆 패널에 띄운 모습.
2. Before/After 프롬프트 나란히 비교. 홍아린은 자소서 첨삭과 엑셀 표 정리로 프롬프트 차이를 화면에서 비교한다(https://www.youtube.com/watch?v=Y6avWpky4Q8). 온선은 70대 부모님 2박 3일 서울 여행으로 "모호한 질문 vs 구체적 질문 + 형식 지정(표·한 줄 요약)"을 대비한다(https://www.youtube.com/watch?v=EBqnrmnp_i8). 위키독스 17625는 "같은 질문, 다른 결과" 실험 장을 따로 둔다(https://wikidocs.net/book/17625).
3. 비유 한 개로 원리를 심는다. 3Blue1Brown의 "대본 완성 챗봇"과 다음 단어 확률(https://www.youtube.com/watch?v=LPZh9BOjkQs; 프레임 0:40 카드 스택 애니메이션, 3:45 시간 척도 피라미드), Karpathy의 "LLM은 꿈을 꾼다/압축"(https://www.youtube.com/watch?v=zjkBMFhNj_g; 프레임 10:00 환각 예 3열 슬라이드: Java 코드·상품·위키 글), EBS의 "모르면 찍기"(https://www.youtube.com/watch?v=t4FIMh_LNcg), MCP의 "AI용 USB-C 포트"(https://modelcontextprotocol.io/docs/getting-started/intro). 국내 Claude 강의는 CLAUDE.md = 알림장·신입 온보딩 문서, 에이전트 = 직원 채용, Cowork = AI 비서 채용으로 통일되어 있다(https://www.inflearn.com/course/claude-code-basic-ta , https://www.inflearn.com/course/temp_342295?cid=342298).
4. 챕터를 5~10분 단위로 쪼갠다. 3Blue1Brown 8분, Claude Academy 3~15분 마이크로 튜토리얼(https://academy.claude.com/collections/claude-for-you), HappyAI 5분 단위 프로젝트(https://www.inflearn.com/course/mastering-practical-2), 나도코딩 14챕터(https://www.youtube.com/watch?v=JHYnBCqL-Dc). 긴 풀코스(1~10시간)는 조회수가 높아도 완주가 어렵다고 소스들이 스스로 지적한다(https://www.youtube.com/watch?v=eKasugoHjj4 2:48:40, https://www.youtube.com/watch?v=ZTt3oKiVq-w 9:41).
5. 자기 일(업무 시나리오)로 연습시킨다. Kevin Stratvert는 "Q3 웹사이트 리디자인 이메일"을 한 요청으로 계속 고쳐 나간다(https://www.youtube.com/watch?v=poM2n8fBcag). Claude Academy는 역할을 먼저 알려 주면 맞춤 가이드를 주고 15분짜리 사용 사례(한 주 계획, 업체 제안서 비교)를 둔다(https://academy.claude.com/collections/claude-for-you). 인프런 HappyAI는 짧은 프로젝트가 많아서 "내 업무와 맞는 하나가 걸린다"는 점이 긍정 평가 요인(ko-platform-courses.json insights 10번, https://www.inflearn.com/course/mastering-practical-2).
6. 첫 10분 안에 결과를 보게 한다. 패스트캠퍼스 클로드 코드 입문은 "첫 10분 안에 결과"로 시작해 환경 설계로 넘어간다(https://fastcampus.co.kr/biz_online_claudecodebible). 시청률이 높은 한국어 영상은 가입 → 첫 질문까지 3분(beginner-ko-video.json insights 11번).
7. 즉각 피드백 장치를 둔다. Google Prompting Essentials의 Coach가 리뷰에서 가장 도움된 기능으로 꼽혔다(https://www.coursera.org/specializations/prompting-essentials-google). 홍아린·온선 정도만 비교·체크리스트를 쓰고 나머지 한국어 영상은 "따라만 하고 평가하지 않는다"(beginner-ko-video.json insights 14번).
8. 한계는 체험으로 가르친다. Anthropic 한계 코스는 짧은 설명 + 체험 실습 + 진단 절차(이상한 출력을 분류 → 해당 속성에서 위치 확인 → 표적 수정)(https://academy.claude.com/courses/ai-capabilities-and-limitations). "환각을 운이 아니라 메커니즘으로"가 핵심.
9. 도구가 바뀌어도 쓰는 프레임을 둔다. 4D(https://www.youtube.com/watch?v=W4Ua6XFfX9w ; 프레임 2:40 4D 도식과 3줄 요약 박스), Models·Apps·Harnesses(https://www.oneusefulthing.org/p/a-guide-to-which-ai-to-use-in-the), 증강 → 자동화 → 조직화(https://www.youtube.com/watch?v=wP48xJLWuB0 ; 프레임 6:20 3단 표). 장피엠의 3단계는 "도구 나열이 아니라 일하는 방식의 단계"로 방향을 줘서 호평이나, 3단계(코딩 에이전트)는 초보에게 큰 점프라는 한계도 기록됨.
10. 난이도·읽는 시간·유형을 상단에 표기한다. Learn Prompting의 난이도 이모지 + 읽기 시간(https://learnprompting.org/docs/basics/introduction), Microsoft의 Learn/Build 라벨과 레슨마다 영상·글·코드·추가자료 4요소(https://github.com/microsoft/generative-ai-for-beginners), Claude Academy의 배치 퀴즈(https://academy.claude.com/).
11. 완주 장치. 완주 환급·페이스메이커·AI 튜터·피어 리뷰(https://www.venturesquare.net/1079158/), 4주 로드맵의 매주 "보여주고 고치기"(https://www.gpters.org/news/post/nondeveloper-ai-study-dont-rFK4hzaaGyDxrTC), 공공교육의 소규모 10~15명 + 1:1 서포터(https://dnublog.co.kr/2025/09/20/디지털배움터-디지털교육-교육과정과-신청방법-3분정리/). 자기 속도 온라인 서비스인 프롬핏에서는 "결과물을 저장·공유하는 체크포인트"로 번역해야 한다.
12. 편집 스타일(프레임에서 확인). 한국어 상위 영상 다수가 우하단 강사 원형 화면 + 하단 자막 + 화면 녹화이고(https://www.youtube.com/watch?v=EBqnrmnp_i8 , https://www.youtube.com/watch?v=vsw3OSVBSm0), 개념 영상은 슬라이드 + 데이터 출처 각주(https://www.youtube.com/watch?v=AHlWV-nI9yo)를 쓴다. 해외 영상은 스폰서 구간이 흔하고(Jeff Su, Tina Huang, Kevin) 학습 흐름을 끊는다고 원본에서 지적(https://www.youtube.com/watch?v=KmcTu2EigTs , https://www.youtube.com/watch?v=p09yRj47kNM).

---

## 4. 학습자 막힘 지점과 오해

증거 수준 표시: [직접]=강의·영상에서 관찰 / [후기]=수강평·리뷰 / [간접]=교육자·블로거의 서술 / [추정]=소스 간 정황. Reddit·네이버 카페 등 커뮤니티 원문은 읽지 못했다(learner-pain-pedagogy.json note).

| # | 막힘·오해 | 증거 |
|---|---|---|
| 1 | AI를 구글처럼 쓴다(키워드만 던지고 일반적인 답에 실망) | [간접] Mollick https://www.oneusefulthing.org/p/getting-started-with-ai-good-enough ; 한국어 코스 페이지의 같은 서술(learner-pain-pedagogy.json insights 1번). "구체적으로 묻기" 강의가 시작점인 이유 |
| 2 | 빈 입력창 앞에서 뭘 물을지 모른다 | [간접] Claude Academy가 역할 먼저 → 맞춤 사용 사례로 해결(https://academy.claude.com/collections/claude-for-you). 4주 로드맵도 "내 업무 하나 고르기"가 1주차(https://www.gpters.org/news/post/nondeveloper-ai-study-dont-rFK4hzaaGyDxrTC) |
| 3 | 답이 랜덤처럼 느껴진다(그럴듯한 가짜 출처를 대고, 쉬운 지시는 무시) | [간접] Anthropic 한계 코스가 이 경험을 출발점으로 삼음(https://academy.claude.com/courses/ai-capabilities-and-limitations) |
| 4 | 프롬프트를 "복붙해서 되는 것"으로 오해해 원리가 안 남는다 | [후기] 인프런 Neo 강의에 "프롬프트를 어떻게 직접 쓰는지 몰라 10%도 이해 못 했다"는 후기, 강사 답은 "대화한 뒤 프롬프트로 만들어 달라고 하라"(https://www.inflearn.com/course/learn-claude-faster). 마빈ai 100프롬프트는 암기식으로 흐를 위험(https://www.inflearn.com/course/100가지-프롬프트-ai), 패스트캠퍼스는 "프롬프트 1만개" 마케팅(https://fastcampus.co.kr/biz_online_chatgptwork) |
| 5 | 강의 화면과 내 화면이 달라 따라가지 못한다 | [후기] Masocampus Claude 입문(수강생 748명)의 저평점 후기 "3.7/3.6 화면이라 지금과 다르다", "무료판과 달라 따라가기 힘들다"(https://www.inflearn.com/course/처음부터-차근차근-클로드ai-입문). 반대로 2026-06 리뉴얼한 김용성 강의는 4.8 유지(https://www.inflearn.com/course/ai-리터러시-저자직강-모든-직장인이) |
| 6 | 무료 플랜에서는 시연한 기능을 못 쓴다 | [직접] 그린코끼리 영상의 리서치는 Pro부터라 무료 학습자는 시연을 못 따라함(https://www.youtube.com/watch?v=O6Lw_4Hh0mQ). 해외는 Kevin이 무료/Plus 기능을 구분해 표시(https://www.youtube.com/watch?v=poM2n8fBcag). facts.md도 리서치·Claude Code·과거 채팅 검색은 유료 |
| 7 | 웹검색·확장 사고·리서치·프로젝트 같은 이름이 헷갈린다 | [직접] 그린코끼리가 가장 헷갈리는 지점으로 지목(https://www.youtube.com/watch?v=O6Lw_4Hh0mQ). beginner-ko-video.json insights 4번 |
| 8 | 무료/유료 차이와 모델 선택으로 "왜 막히지"가 생긴다 | [직접] 디지털거북이가 초반에 무료/유료 제한과 모델 선택을 다뤄 사전 예방(https://www.youtube.com/watch?v=vsw3OSVBSm0). facts.md: 도구마다 한도 방식이 다름(ChatGPT Free 일상 텍스트 무제한·업로드 하루 3개, Claude Free 5시간+주간 한도) |
| 9 | 도구가 너무 많고 "써도 달라지는 게 없다" | [직접] 장피엠 영상의 도입 훅(https://www.youtube.com/watch?v=wP48xJLWuB0, 135k뷰). Mollick의 약 10시간 직접 사용해야 직관이 생긴다는 주장(https://www.oneusefulthing.org/p/getting-started-with-ai-good-enough, [간접]) |
| 10 | 언제 맡기고 언제 맡기면 안 되는지 판단 못 한다 | [간접] Mollick 15-and-5 목록(https://www.oneusefulthing.org/p/15-times-to-use-ai-and-5-not-to), 4D의 Delegation(https://www.youtube.com/watch?v=W4Ua6XFfX9w). 대부분 프롬프트 강의가 이 판단을 비워 둔다 |
| 11 | 결과를 검증하지 않는다(도구 수집만 하고 검증·기밀 입력을 놓침) | [간접] 오픈위키 3대 함정: 도구 수집, 검증 없음, 기밀 데이터(https://wikidocs.net/blog/@openwiki/21863/). 국내 강의는 안전·검증을 뒤쪽 한 차시나 5분 정도로 둠(Masocampus 주의사항 5분, 인비온 14차시, ko-platform-courses.json insights 6번) |
| 12 | 공부만 하고 만든 것이 없다 | [간접·자기홍보 주의] GPTers가 "학습이 만들기 없이 끝난다"를 가장 흔한 실패로 지목, 막힌 지점은 도메인 환경 준비·실데이터 입력·결과 정오 판단(https://www.gpters.org/news/post/nondeveloper-ai-study-dont-rFK4hzaaGyDxrTC). 참가 8,000명·만족도 4.8은 자기 보고 |
| 13 | 환경 설치(터미널·Node·Git·파이썬)에서 이탈 | [후기] 비개발자 표방 Claude Code 강의가 터미널부터 시작(https://fastcampus.co.kr/b2g_mb_claudeorgauto), 반대로 터미널 없는 앱 기반 강슬기 강의가 수강평 105·4.7(https://www.inflearn.com/course/claude-code-basic-ta). 초급 코스는 설치 요구가 없어야 한다는 근거 |
| 14 | 나이·불안("나는 뒤처졌나") | [간접] 시니어 대상 영상 조회수가 상위권(https://www.youtube.com/watch?v=S5CjDAvcCFE 120만, https://www.youtube.com/watch?v=EBqnrmnp_i8 26만, 가족 일상 사례로 문턱을 낮춤). 해외 로드맵은 "뒤처지지 않았다, 도메인 전문성이 강점"으로 시작(https://genaiunplugged.substack.com/p/2026-ai-learning-roadmap-for-non) |
| 15 | 알고리즘 회피·과소 위임(전문가일수록 AI를 덜 맡김) | [간접] Mollick 계열(learner-pain-pedagogy.json insights 5번). 확인된 건 서술뿐이라 우리 코스에 반영할 때는 가설로 취급 |

---

## 5. 흔한 오류·낡은 정보

facts.md(2026-12-07 공식 페이지 직접 확인) 기준. M/L은 신뢰도 낮음.

| 소스 주장 | 문제 | 교정(facts.md) |
|---|---|---|
| "무료 플랜은 Opus 불가·최대 Sonnet"(https://www.youtube.com/watch?v=O6Lw_4Hh0mQ, 2026-04) | 방향은 현재와 같으나 라인업이 바뀜 | Claude 무료는 Sonnet·Haiku(Opus·Fable 없음). 현행 라인업은 Fable 5.2 / Opus 5.5 / Sonnet 5.5 / Haiku 5.5. 리서치·Claude Code·과거 채팅 검색은 유료. https://claude.com/ko/pricing |
| ChatGPT 요금 "Free 0 / Plus 20 / Pro 200달러"(https://www.youtube.com/watch?v=EBqnrmnp_i8, 2025) | 플랜 구성이 달라짐 | 현재 Free / Go / Plus / Pro(3개 사용량 등급) / Business / Enterprise. Free·Go에는 광고가 나올 수 있음. Go/Plus/Pro 금액은 가격 페이지에서 추출 못 했으므로(L) 강의에 금액을 쓰지 말 것. https://chatgpt.com/ko-KR/pricing/ |
| "무료는 ChatGPT가 덜 똑똑한 모델로 바뀜" 류의 일반 설명 | 도구마다 다름 | ChatGPT Free는 일상 텍스트 대화 무제한(악용 방지 제한), 이미지·업로드는 별도 한도. Claude Free는 5시간 단위 + 주간 한도. Gemini는 5시간마다 새로고침 + 주간 한도. https://help.openai.com/en/articles/9275245-chatgpt-free-tier-faq |
| 나도코딩 1시간 특강(2025, https://www.youtube.com/watch?v=JHYnBCqL-Dc): 번역 결과를 "믿겠다"며 진행, 영상의 UI·모델은 구버전 | 검증 습관이 빠진 시연 | 초급 필수로 환각 확인 습관을 넣어야 한다는 반례. 9번(환각) 강의가 이미 대응 |
| 메타코드 2023(https://www.youtube.com/watch?v=3dEzMRL5VMk , https://www.youtube.com/watch?v=yux_9YJ9YcM): 셀프 어텐션·임베딩 설명, 3년 전 UI | 비전공 초급에 과함 + 멀티모달·추론 모델·에이전트 누락 | 초급에는 "다음 단어 예측 → 그럴듯한 거짓말(환각) → 학습 시점 이후는 모름(웹검색)" 3가지로 충분 |
| 디지털배움터 요약 블로그의 "바드(Bard)"(https://dnublog.co.kr/2025/09/20/디지털배움터-디지털교육-교육과정과-신청방법-3분정리/) | 이름이 2024년에 Gemini로 개편됨 | Gemini. 블로그 자체가 공식 아님 |
| 인프런 Gemini 강의의 "Gems 비서 만들기"(https://www.inflearn.com/course/ai-cheat-key-gemini) | Gems가 사라지는 중 | 2026년 11월부터 개인 계정의 Gem은 스킬로 자동 전환. https://support.google.com/gemini/answer/15146780?hl=ko |
| 인비온 "내 GPT 만들기", 정상우 "GPTs" 등(https://invione.com/course/lifelong-education-voucher/1/000000007020 , https://www.inflearn.com/course/ai-리터러시-생성형ai-기초지식) | 개인 계정에서는 불가 | 개인 ChatGPT(Free/Go/Plus/Pro)는 새 GPT 만들기·게시 불가, 기존 GPT 사용만 가능. 만들기는 Business/Enterprise/Edu. Free FAQ |
| Google AI Essentials "4시간 완료"(https://www.coursera.org/specializations/ai-essentials-google), Prompting Essentials "4시간"(https://www.coursera.org/specializations/prompting-essentials-google) | 페이지 표기가 강좌 합계와 불일치(합계 8시간, 6시간). 또 Prompting/AI Essentials가 AI Professional Certificate로 통합되었다는 서술이 다른 소스에 있음(https://grow.google/ai-professional/) | 두 형태가 병존해 보임(M). 외부 시간·가격 인용 전 재확인 |
| 조코딩 1강의 특정 모델 ARC-AGI 수치(https://www.youtube.com/watch?v=AHlWV-nI9yo) | 자막 기준으로 사실 확인 불가 | 커리큘럼 인용 금지(원본 지적) |
| Mollick 2026-02 "Models/Apps/Harnesses" 글의 모델명(GPT-5.2/5.3, Opus 4.6, Gemini 3 Pro) | 2026-12 기준 낡음 | 프레임은 유효, 모델명은 인용 금지(https://www.oneusefulthing.org/p/a-guide-to-which-ai-to-use-in-the) |
| Karpathy 2023(https://www.youtube.com/watch?v=zjkBMFhNj_g), 3Blue1Brown의 "GPT-3 학습 텍스트 읽는 데 2600년"(https://www.youtube.com/watch?v=LPZh9BOjkQs) | 모델·수치는 2023 이전 | 개념은 유효. 수치 인용 금지, 영상은 "원리 영상" 링크로 사용 |
| Anthropic 프롬프트 튜토리얼(https://github.com/anthropics/prompt-eng-interactive-tutorial) | Claude 3 Haiku 기준, prefill 등 구식 기법(공식 안내) | 원리(구조·명확·역할·분리·예시)는 유효, 기법은 현행 문서(https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)로 확인 |
| "역할 주기 = 큰 효과" 단정(https://www.youtube.com/watch?v=Y6avWpky4Q8 , https://wikidocs.net/blog/@knarchive/14311/ , 6요소 틀 https://www.inflearn.com/course/직장인위한-gpt-활용-part1) | 최신 모델에서는 효과가 작거나 근거 없이 단정. Anthropic 현행 가이드는 명확한 맥락·동기(이유 설명)·예시 3~5개를 강조(https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) | 역할은 "맥락의 일부"로 낮추고, 목적·독자·형식·예시를 먼저 가르칠 것. 현재 04강 "역할과 목적 알려 주기"는 목적 비중이 있어 방향은 OK |
| "프롬프트 엔지니어링은 끝났다"(https://www.youtube.com/watch?v=hLFnGFYJ3vs) | 제목이 과격, 초보가 기본기를 건너뛸 위험(원본 지적) | 맥락·형식·예시를 구체적으로 쓰는 불변 원리는 유지, 도구별 비법은 부록 |
| 외부 링크 이전: skilljar → academy.claude.com, docs.anthropic.com → platform.claude.com, ai.google.dev → aistudio.google.com(official-courses-roadmaps.json insights 15번). facts.md: `support.claude.com/en/articles/8602283-about-free-claude-usage` 현재 404 | 깨진 링크 | 교체 대상은 facts.md 5절 16번 참조 |
| 기사형 로드맵의 채용 통계(64%, 78%, 70%)(https://wikidocs.net/blog/@openwiki/21863/), GPTers 8,000명·4.8(https://www.gpters.org/news/post/nondeveloper-ai-study-dont-rFK4hzaaGyDxrTC), Learn Prompting "300만+ 사용자"(https://learnprompting.org/docs/introduction) | 2차·자기 보고 수치 | 우리 코스에 복사 금지 |

제목 과장 패턴("99%가 모른다", "이 영상 하나로 끝", "2027 풀버전", "get paid")은 한국어·영어 모두 흔하고 신뢰를 깎는다(beginner-ko-video.json insights 2번, https://www.youtube.com/watch?v=eKasugoHjj4 , https://www.youtube.com/watch?v=g326FZa94FU).

---

## 6. 우리 현재 코스와 비교

현재 초급은 10강, 합계 94분, 강마다 퀴즈 2~3문항(courses.json). 01·09·10강 본문을 확인했고 02~08강은 목차·facts.md의 수정 항목 기준이다.

### 6-1. 우리가 이미 더 잘하는 것(유지)

- 환각을 별도 13분 강의로 두고 "가려내는 3단계(출처 요구 → 직접 열기 → 확인)"와 "맞장구(아첨) 막기"까지 다룬다(09강). 국내 영상·강의 다수가 환각을 거의 다루지 않거나 뒤쪽 5분으로 처리하는 것과 대비된다(ko-platform-courses.json insights 6번, https://www.youtube.com/watch?v=JHYnBCqL-Dc). 출처 3개 이상 교차검증·"모르면 모른다고" 문장(https://www.youtube.com/watch?v=Y6avWpky4Q8)과도 일치.
- 매 강 퀴즈와 Before/After 대화 시연(01강 ChatDemo). 국내 영상이 평가 장치를 거의 안 쓰는 점(beginner-ko-video.json insights 14번)과 비교해 강점.
- 광고·스폰서 없음, 가격·모델 수치를 본문에 박지 않는 정책(facts.md 5절 19번). 상위 영상의 스폰서 삽입과 요금제 낡음 문제를 피한다.
- "다음에 올 말 예측" 비유를 1강 첫 단락에서 한 문단으로 심는다. 3Blue1Brown 모델과 방향이 같고, 길이는 훨씬 짧아 적절.
- 개인정보·학습 끄기 설정을 독립 강의로 구체 경로까지 안내(10강). 소스들은 이를 뒤쪽 한 차시·5분으로 두거나 과장 마케팅과 함께 다룬다.

### 6-2. 빠진 것(갭)

| 갭 | 근거 | 제안 |
|---|---|---|
| G1. 웹검색·딥리서치 켜는 법과 "학습 시점 이후는 모른다"는 지식 컷오프 개념 | Andrew Ng·Google 인증·그린코끼리가 모두 앞쪽에 둠(https://www.youtube.com/watch?v=8ib4Qnh2HFE , https://grow.google/ai-professional/ , https://www.youtube.com/watch?v=O6Lw_4Hh0mQ). 현재 1강은 "최신 정보에 약하다"만 말하고 09강은 출처 링크를 요구. 본문 검색으로 '딥리서치/NotebookLM' 언급이 없음을 확인 | 환각 강의 앞 또는 1강 후반에 "검색 켜기 vs 안 켜기" 한 레슨. 딥리서치는 한 줄 언급(무료 한도 L) |
| G2. 프로젝트·메모리·지침(맥락을 남기는 기능) | 2025~26 영상에서 급증(https://www.youtube.com/watch?v=O6Lw_4Hh0mQ , https://www.youtube.com/watch?v=p3840QxlYzc). 현재는 07강 일부와 중급 8강("나만의 GPTs·스킬·프로젝트")에만 있음 | 초급에는 "프로젝트 = 지침 + 예시 파일" 한 단락만 소개하고 실습은 중급. facts.md 17번(GPTs 표현 수정)과 같이 처리 |
| G3. 도구 선택·비교("언제 어떤 AI") | 비교 강의 수요(https://www.inflearn.com/course/ai-리터러시-저자직강-모든-직장인이 , https://www.youtube.com/watch?v=r2vYObllqJU) | 02강의 가입 표에 "어떤 걸 먼저 쓰나" 기준 3줄 추가(한도·파일·검색·한국어 UI), 가격 금액은 쓰지 않음 |
| G4. "언제 맡기고 언제 안 맡기나" 판단(위임) | 4D, Mollick 15-and-5(https://www.youtube.com/watch?v=W4Ua6XFfX9w , https://www.oneusefulthing.org/p/15-times-to-use-ai-and-5-not-to). 현재는 01강 표 한 개 | 01강 표를 "맡겨도 되는 일 / 확인 후 쓸 일 / 맡기면 안 되는 일" 3칸으로 확장하거나 10강 앞쪽으로 이동 |
| G5. 무료 vs 유료 "되는 것/안 되는 것" 표 | courses.json 02강 목표 "무료 요금제 차이"인데 본문에 실제 표가 없다고 facts.md 5절 13번이 지적 | facts.md 1절 표로 작성(금액 제외) |
| G6. 모델 선택(기본 모델 vs 생각하는 모델 "Think") | 디지털거북이가 초반에 다룸(https://www.youtube.com/watch?v=vsw3OSVBSm0). facts.md: Free는 기본 모델, 어려운 질문은 "Think" 선택 | 02강 또는 05강에 "깊이 생각하게 하는 버튼" 박스(모델명 쓰지 않기) |
| G7. 프롬프트를 "복붙"이 아니라 "내 말로 쓰는 법"으로 | 후기 지적(https://www.inflearn.com/course/learn-claude-faster) | 현재 구조(구체성 → 역할 → 형식 → 예시)는 이미 원리형. 각 강 끝에 "내 상황으로 바꿔 쓰기" 단계를 유지·강화 |
| G8. 즉각 피드백(자기 프롬프트 점검) | Google Coach(https://www.coursera.org/specializations/prompting-essentials-google) | 프롬프트 체크리스트(누구에게·형식·분량)를 03~06강 공통 하단 박스로. AI에게 "내 프롬프트를 점검해 줘"라고 시키는 연습 문장도 가능 |
| G9. 습관화(2~4주 계획, 시간 기록) | https://wikidocs.net/blog/@openwiki/21863/ , Mollick 10시간 | 10강 "다음 단계"에 7일 연습 과제 + 전/후 소요 시간 기록 |
| G10. 이미지 생성·멀티미디어 | 영상 7건(https://www.youtube.com/watch?v=EBqnrmnp_i8) | 초급 필수는 아님. 8강에서 이미 사진 입력은 다룸. 이미지 "만들기"는 중급 이후 또는 선택 부록 |

### 6-3. 중복·과잉·순서 문제

- 03~06강(구체성 · 역할/목적 · 형식 · 예시)은 소스 대부분이 한 영상 한 장(홍아린 3개 기본기, Jeff Su 공식 한 영상 8분)으로 가르친다. 우리는 4강 × 8~10분 = 35분으로 분량이 크지만, 강마다 Before/After가 있어 이해하기 좋고 비개발자 대상이므로 "중복"이라 부르기는 어렵다. 다만 각 강이 독립적이어서 한 번에 합쳐 쓰는 연습(03~06 통합 실습)이 없다면 추가할 만하다(본문 미확인).
- 안전(10강)이 마지막에 위치. 소스들은 뒤쪽에 두는 경향이 있고 이것이 오히려 약점이라는 지적이 다수(ko-platform-courses.json insights 6번; learner-pain-pedagogy.json insights 14번: "검증·기밀 규칙은 마지막 장이 아니라 매 실습의 반복 단계"). 제안: 02강(첫 대화) 시작 전에 "넣으면 안 되는 정보 3가지" 한 박스를 앞당기고, 10강에서 상세 설정(끄는 법)을 다룬다.
- 07강(12분)이 가장 큰 다섯 개 주제를 담는다(수정 요청, AI가 먼저 묻기, 새 창으로 넘기기 등). 소스 기준으로 "AI가 먼저 질문하게 하기"는 별도 팁으로 인기가 있다(https://www.youtube.com/watch?v=Y6avWpky4Q8). 분량이 길면 분할 후보.

### 6-4. 자를 것(초급에서 빼야 할 것)

- 셀프 어텐션·임베딩·트랜스포머(https://www.youtube.com/watch?v=3dEzMRL5VMk): 초급 불필요. 현재 코스에 없음, 유지.
- 금액·요금제 숫자, 모델명·모델 버전 비교: 본문에 쓰지 말고 "확인일이 붙은 박스"로 분리(beginner-ko-video.json insights 10번).
- 벤치마크·성능 자랑(ARC-AGI 등)(https://www.youtube.com/watch?v=AHlWV-nI9yo): 동기부여는 한 문단으로 끝.
- Claude Code·터미널·에이전트·n8n 설치 실습: 초급에서 제외(고급 코스로).
- "99% 모르는" 류의 과장 문구와 "프롬프트 1만개" 식 암기 모음.

### 6-5. facts.md의 초급 수정 항목과의 관계

facts.md 5절 1~16번(01·02·08·10강 수정, 출처 주석 교체, lastVerified 갱신)은 이 분석과 독립적으로 반드시 반영해야 한다. 이 문서의 G5(무료 표)·G6(모델 선택)·G1(검색)과 겹치는 항목은 facts.md 10·13·15번.

---

## 7. 이 단계 경계 제안

### 7-1. 초급 레벨은 따로 존재해야 하는가: 예, 단 "증강(사용·판단) 레벨"로 한정

- 증거: 장피엠의 증강 → 자동화 → 조직화(https://www.youtube.com/watch?v=wP48xJLWuB0), UNESCO 이해 → 적용 → 창작(https://www.unesco.org/en/articles/ai-competency-framework-students), AILit 관계 맺기 → 만들기 → 관리 → 형성(https://ailiteracyframework.org/), 4주 로드맵의 "습관 → 프롬프트 설계 → 자동화"(https://wikidocs.net/blog/@openwiki/21863/), 마빈ai의 초급/중급/고급 3분할(https://www.inflearn.com/course/100가지-프롬프트-ai). 3~5단계 래더에 대부분 수렴하고, 맨 앞단은 "사용하고 판단하기"다.
- 초급의 정의: 설치·코딩 없이 브라우저/앱에서 대화형 AI를 쓰며, 질문을 구체화하고 결과를 확인·수정하고 안전하게 쓴다. 성공 기준은 "내 일 하나를 AI와 끝까지 마치고(결과물 저장) 그 결과가 맞는지 스스로 확인했다".
- 도구 사용법(Claude 101, ChatGPT 시작)과 AI 소양(4D, 한계 이해)을 분리해 두는 공식 카탈로그 구조(https://academy.claude.com/courses)는 우리에게도 유효. 초급 안에서는 "도구 화면 따라 하기"를 최소화하고 판단·검증 습관을 중심 축으로 둔다.

### 7-2. 초급에 속하는 것(제안)

1. AI가 무엇이고, 무엇을 잘하고 못하는지(다음 단어 예측, 환각, 학습 시점 이후는 모름) + 맡길 일 판단표
2. 가입 + 첫 대화 + 무료/유료 차이(금액 없이) + 도구 고르는 기준
3. 구체적으로 묻기, 목적·상황, 형식, 예시(현재 03~06)
4. 대화로 다듬기, 긴 대화 새 창으로 넘기기(07)
5. 파일·사진 올리기 + 업로드 한도(08)
6. 웹검색 켜기(최신 정보)와 출처 확인(신규 G1 + 09)
7. 환각·팩트체크·맞장구 방지(09)
8. 개인정보·학습 설정·임시 채팅(10)
9. 프로젝트(지침 + 파일)는 "이런 기능이 있다" 소개 정도만, 내 첫 프롬프트 모음 만들기(10)

### 7-3. 이전(없음) / 다음(중급)으로 넘기는 것

- 중급으로: 자료와 지시 분리, 프롬프트 뼈대 조립, 체이닝, 자기 검토·루브릭, 긴 대화 맥락 관리, 프로젝트·스킬 재사용, 추론 모델별 쓰기, AI 티 지우기(현재 중급 목차 그대로, courses.json). 프로젝트·메모리를 어느 쪽에서 가르칠지는 G2 처럼 "초급 소개 → 중급 실습"으로 분담.
- 중급으로 넘길 후보: 딥리서치 실습, NotebookLM, 이미지 생성, Claude의 아티팩트·커넥터·스킬.
- 고급으로: 에이전트·자동화·MCP·API·Claude Code·Cowork(국내 신규 강의는 이 영역에 쏠림: ko-platform-courses.json insights 1번). 초급에 포함하는 영상·강의가 늘고 있으나(https://www.youtube.com/watch?v=Y3Xz4C3kgBA , https://www.inflearn.com/course/temp_342295?cid=342298), 터미널·유료 플랜·개념 과밀(MCP·Skill·Agent·Plugin을 한 강의 37분에 몰아 줌, https://www.inflearn.com/course/claude-code-basic-ta)이라는 문제가 있다. 초급에는 에이전트를 한 문단 "미리 보기"로만.
- 용어 하나: 초급 마지막 강의의 "다음 단계 고르기"는 현재 중급(프롬프트 기법)과 고급(자동화) 사이의 선택지를 안내한다. 소스들이 "로드맵 안내를 자기 진단 질문(목표·시간·형식)으로 시작"(https://tilnote.io/pages/6a0a78c3215f88a030c328c9.md)하므로 4문항 자가진단을 넣을 수 있다.

### 7-4. 학습 방식·강의 형태 제안(자유 제안)

1. 레슨 상단에 난이도·소요 시간·완료 기준 고정(https://learnprompting.org/docs/basics/introduction , https://github.com/microsoft/generative-ai-for-beginners). 이미 minutes/outcomes 필드가 있으니 화면 표기만 강화하면 된다.
2. "내 일 하나" 트랙: 1강에서 자신의 일 하나(메일·회의록·여행 계획 중 선택)를 고르고 모든 강의 실습을 그 일에 적용 → 마지막에 결과물 모음. 빈 입력창 문제와 "만든 게 없다" 문제를 동시에 해결(https://www.gpters.org/news/post/nondeveloper-ai-study-dont-rFK4hzaaGyDxrTC , https://academy.claude.com/collections/claude-for-you).
3. 매 강 "확인" 스텝 고정: 마지막 실습 단계마다 "AI가 한 말 중 확인할 것 1개 고르기". 검증을 마지막 장이 아니라 반복 습관으로(learner-pain-pedagogy.json insights 14번).
4. 프롬프트 체크리스트 + "이 프롬프트를 점검해 줘" 연습(Coach 대체). 정답 비교가 아니라 점검 기준 3개(누구·형식·분량 등).
5. 7일 습관 과제 + 전/후 시간 기록(https://wikidocs.net/blog/@openwiki/21863/). 완주 장치를 앱 안에서 "결과물 저장 → 공유 링크"로 구현.
6. 도구별 분기 박스: 같은 실습을 ChatGPT·Claude·Gemini 탭으로 보여 주되 "화면은 바뀔 수 있다, 이름을 찾아 쓰라"는 안내와 확인일 표기. 스크린샷 의존 강의 수명이 6개월이라는 불만(ko-platform-courses.json insights 4번)에 대한 대응.
7. 선택 심화 링크만 외부로: 원리는 3Blue1Brown 8분(https://www.youtube.com/watch?v=LPZh9BOjkQs), 판단·책임 프레임은 Anthropic 4D(개념 참고만, 복제 금지 CC BY-NC-SA), 시니어·완전 초보는 쉬운 말 버전(https://www.youtube.com/watch?v=S5CjDAvcCFE 류).
8. 시니어·불안 완화 카피: "뒤처지지 않았다, 내 일을 아는 것이 강점"(https://genaiunplugged.substack.com/p/2026-ai-learning-roadmap-for-non)을 첫 화면에.

### 7-5. 열린 질문(이 문서에서 확정하지 못한 것)

- 02~08강 본문을 이번에 모두 읽지는 않아 갭 G7·통합 실습 유무는 본문 확인이 필요.
- ChatGPT Go/Plus/Pro 금액, 한국어 UI 라벨, Gemini 무료 딥리서치 한도(facts.md 확인 못 한 항목)는 그대로 미확인.
- 학습자 막힘(4절)은 커뮤니티 원문이 아닌 간접 증거. 실제 프롬핏 학습자의 이탈 지점(분석 데이터·퀴즈 오답률)로 보강할 필요.
- skim 소스 147건은 제목·메타 수준 평가이므로 개별 영상의 실제 정확성은 판정하지 못했다.

# 전문가(Expert) 단계 종합 분석

작성일 2026-12-07 / 입력: expert-ko, expert-global, official-courses-roadmaps, ko-platform-courses, blogs-guides, facts.md, courses.json
표기: 출처 URL은 괄호 안에 넣었다. 같은 글이 두 파일에 중복된 경우(Anthropic building-effective-agents, Hamel evals, Learners School 등)는 한 번만 센다.
주의: 아래 "빈도" 숫자는 5개 JSON을 읽고 내가 손으로 센 값이다(오차 약 ±2). 통계 도구로 뽑은 값이 아니다.

---

## 1. 소스 개요

### 1-1. 규모
- 5개 파일 합계 193건(43 + 37 + 41 + 36 + 36, 파일 간 중복 포함. 중복 제거 시 약 180건). 레벨 태그는 파일마다 기준이 달라 "전문가" 태그는 19건, "고급" 54건, 나머지는 초급·중급·mixed다.
- 언어: 한국어 약 88건, 영어 약 105건.
- 깊이: deep(페이지 본문·목차를 직접 읽음) 65건, skim(검색 스니펫 또는 첫 2~4천 자만 읽음) 128건. 즉 3분의 2는 얕게 읽은 자료다. expert-ko는 43건 중 9건만 deep이고(https://www.inflearn.com/course/랭체인으로-만드는-rag-활용-평가 등), expert-global은 37건 중 10건이 deep이다.
- 영상: 전문가 단계에서 프레임까지 본 영상은 Karpathy 1건뿐이고(https://www.youtube.com/watch?v=7xTGNNLPyMI), 테디노트 3시간 영상은 21:30 부근 1개 프레임만 봤다(https://www.youtube.com/watch?v=W_uwR_yx4-c). 영상 자료는 사실상 표본 2건이라는 한계가 있다. "1초 단위 분석"은 이번 입력으로는 수행되지 않았다.
- 공급 편중: expert-global의 약 17건이 Anthropic 공식 자료다. 한국어 전문가 자료는 LangChain/LangGraph 기반 유료 강의와 위키독스 책이 대부분이다.
- 가장 큰 구조적 문제: 전문가 단계 소스의 거의 전부가 "개발자 대상"이다. 비개발자용 전문가 자료는 거의 없다(예외적으로 근접한 것이 https://fastcampus.co.kr/data_online_agentengineering, https://wikidocs.net/book/22347).

### 1-2. 가장 유용한 소스 TOP 10

| # | 소스 | URL | 왜 유용한가 |
|---|---|---|---|
| 1 | Learners School: AI 에이전트 입문(위키독스, 2026-11) | https://wikidocs.net/book/22347 | 전문가 코스 뼈대와 가장 가깝다. API → 도구 → 패턴 → 메모리 → RAG → MCP → 멀티에이전트 → 평가 → 보안·비용·배포 → 캡스톤 순서, "쓰지 말아야 할 때" 레슨, 빵집 예제, 확인문제를 갖췄다. 본문은 못 읽고 목차만 확인했다. |
| 2 | Building effective AI agents(Anthropic) | https://www.anthropic.com/engineering/building-effective-agents (다른 파일에는 https://www.anthropic.com/research/building-effective-agents) | 워크플로우 vs 에이전트 구분, "필요가 측정될 때만 복잡도를 올린다"는 원칙. 본문이 "2024-12 이후 도구 환경이 바뀌었다"고 스스로 밝힌다. |
| 3 | 랭퓨즈 LLMOps 튜토리얼(위키독스, 2026-11) | https://wikidocs.net/book/18182 | 트레이싱·LLM 심사·비용·PII·에이전트 trajectory 평가를 한 흐름으로 다룬다. 한국어로 드문 자료. 비개발자에겐 과해서 후반부용이다. |
| 4 | AI Evals Email Course(Hamel Husain, Shreya Shankar) | https://ai.hamel.dev/eval-course | "오류 분석 먼저, 자동화는 나중" 방법론. 평가 교육에서 가장 재사용 가치가 높다. 유료 코호트로 이어지는 퍼널이라는 점은 감안해야 한다. |
| 5 | Define success criteria and build evaluations(Anthropic) | https://platform.claude.com/docs/en/test-and-evaluate/develop-tests | 성공 기준 → 평가 방식 선택(코드 채점 vs LLM 채점)을 짧게 정리했다. 비개발자에게도 번역 가능한 분량이다. |
| 6 | Best practices for Claude Code | https://code.claude.com/docs/en/best-practices | "프롬프트·CLAUDE.md는 권고, 훅·권한은 보장"이라는 핵심 개념. 위임 후 검증 습관을 다룬다. |
| 7 | Deep Dive into LLMs like ChatGPT(Karpathy, 3:31:24) | https://www.youtube.com/watch?v=7xTGNNLPyMI | 조회수 11.4M. 토큰, 환각, 도구 사용, "생각할 토큰"의 멘탈모델을 비개발자도 따라갈 수 있게 설명한다. 챕터 단위 발췌 시청용. |
| 8 | 부록 E. 출시 전 점검표(tilnote) | https://tilnote.io/pages/69ea580bac767c324892b3a9 | 출시 7일 전/1일 전/당일 체크리스트. 전문가 코스 마지막 레슨의 뼈대로 바로 쓸 수 있다. 조회 17회로 검증도는 낮다. |
| 9 | The lethal trifecta for AI agents(Simon Willison) | https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/ | 개인 데이터 + 신뢰할 수 없는 콘텐츠 + 외부 전송, 세 다리 중 하나를 빼라. 비개발자가 가장 기억하기 쉬운 보안 모델. |
| 10 | 테디노트 LangGraph 3시간 영상 | https://www.youtube.com/watch?v=W_uwR_yx4-c | 조회 15.3만. Naive RAG에서 시작해 평가 → 웹검색 → 쿼리 재작성 → Agentic → Adaptive로 한 모듈씩 얹는 점진 확장. 댓글에 "코드를 몰라도 원리를 알았다"는 반응. 2025-05 영상이라 API는 구버전 가능. |

차점: Claude Academy 카탈로그(https://academy.claude.com/courses, 45분~1시간 모듈 설계), roadmap.sh Prompt & Context Engineering(https://roadmap.sh/prompt-engineering, 어휘 지도), Anthropic prompt caching 문서(https://platform.claude.com/docs/en/build-with-claude/prompt-caching).

---

## 2. 주제 빈도표

전문가 단계에서 가르치는 주제와 다루는 소스 수(중복 제외, 손 집계).

| 주제 | 소스 수 | 대표 소스 |
|---|---|---|
| LangChain/LangGraph 등 프레임워크 | 약 12 | https://www.inflearn.com/course/ai에이전트-구현-rag시스템-랭그래프, https://fastcampus.co.kr/data_online_teddy, https://wikidocs.net/333798 |
| 평가(evals): 평가셋, LLM 심사, 지표 | 약 16 | https://github.com/anthropics/courses/tree/master/prompt_evaluations, https://ai.hamel.dev/eval-course, https://www.datacamp.com/ko/tutorial/rag-evaluation-with-ragas |
| RAG(청킹·임베딩·재순위·Agentic RAG) | 약 14 | https://www.anthropic.com/news/contextual-retrieval, https://www.inflearn.com/course/랭체인으로-만드는-rag-활용-평가 |
| 멀티에이전트·서브에이전트 | 약 12 | https://www.anthropic.com/engineering/multi-agent-research-system, https://academy.claude.com/courses/introduction-to-subagents, https://fastcampus.co.kr/data_online_mcpa2a |
| MCP | 약 11 | https://modelcontextprotocol.io/docs/getting-started/intro, https://academy.claude.com/courses/introduction-to-model-context-protocol, https://huggingface.co/learn/mcp-course/unit0/introduction |
| 보안(인젝션, OWASP, 최소 권한, 키 관리) | 약 11 | https://genai.owasp.org/llm-top-10/, https://owasp.org/www-chapter-seoul/assets/files/TopTenForLLM-ko_KR.pdf, https://aws.amazon.com/ko/blogs/tech/owasp-genai-security-assessment-guide |
| 비용·캐싱·라우팅·배치 | 약 10 | https://platform.claude.com/docs/en/build-with-claude/prompt-caching, https://www.itworld.co.kr/article/4223082, https://wikidocs.net/338736 |
| Claude Code 위임·훅·권한·검증 | 약 9 | https://code.claude.com/docs/en/best-practices, https://academy.claude.com/courses/claude-code-in-action, https://www.inflearn.com/course/mastering-practical-2 |
| 관찰성·트레이싱(Langfuse/LangSmith) | 약 8 | https://wikidocs.net/book/18182, https://www.datacamp.com/ko/blog/langfuse-vs-langsmith |
| 에이전트 vs 워크플로우, "쓰지 말아야 할 때" | 약 8 | https://www.anthropic.com/engineering/building-effective-agents, https://wikidocs.net/book/22347 |
| 컨텍스트 엔지니어링(컨텍스트 로트, 압축) | 약 6 | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents, https://roadmap.sh/prompt-engineering |
| 도구 설계·tool use | 약 6 | https://www.anthropic.com/engineering/writing-tools-for-agents, https://github.com/anthropics/courses/tree/master/tool_use |
| LLM 원리·멘탈모델 | 약 5 | https://www.youtube.com/watch?v=7xTGNNLPyMI, https://academy.claude.com/courses/ai-capabilities-and-limitations |
| 출시·운영 점검(데모→프로덕션) | 약 4 | https://tilnote.io/pages/69ea580bac767c324892b3a9, https://brunch.co.kr/@abrahamsong/181 |
| 거버넌스·법·개인정보 | 약 4(얕음) | https://tilnote.io/pages/69ea580bac767c324892b3a9(DPA 항목만), https://www.elementsofai.com/(EU AI Act 매핑), https://ailiteracyframework.org/ |

### 가르치는 순서(수렴 패턴)
1. 한국어 개발자 강의의 표준: LangChain 기초 → RAG → 평가(작게) → Agent → LangGraph. 평가가 뒤쪽에 있고 비중이 작다. 테디노트 45시간 중 평가는 4시간(https://fastcampus.co.kr/data_online_teddy). 판다스 RAG 강의만 평가를 커리큘럼 중심에 둔다(https://www.inflearn.com/course/랭체인으로-만드는-rag-활용-평가).
2. 책·공식 계열(Learners School, Anthropic 로드맵)은 순서가 다르다. LLM API·구조화 출력 → 도구 호출 → 워크플로우 패턴 → 메모리 → RAG → MCP → 멀티에이전트 → 평가·관찰성 → 보안·비용·배포 → 캡스톤(https://wikidocs.net/book/22347).
3. Anthropic 공식 경로는 평가를 앞에 둔다. API 기초 → 프롬프트 튜토리얼 → 실전 프롬프팅 → 프롬프트 평가 → 도구 사용(https://github.com/anthropics/courses). 프롬프트 개요 문서도 "성공 기준과 테스트를 먼저, 프롬프트는 나중"을 요구한다(https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview).
4. roadmap.sh는 프롬프트 → 컨텍스트 → 에이전트 → 평가 → 보안 순(https://roadmap.sh/prompt-engineering). 평가와 비용은 노드 수가 적다(https://roadmap.sh/ai-engineer).
5. 종합: 보안·비용·운영은 거의 모든 소스에서 "마지막"이다. 이것이 학습자 막힘의 원인이 된다(4절 참고).

---

## 3. 잘 가르치는 방식

| 기법 | 출처 예시 | 왜 통하나 |
|---|---|---|
| 평가를 먼저 가르치기(오류 분석 → 지표 → 자동 심사) | Hamel은 실제 trace를 읽는 오류 분석을 먼저 한다(https://ai.hamel.dev/eval-course). Anthropic 평가 강의는 사람 채점 → 코드 채점 → 모델 채점 사다리(https://github.com/anthropics/courses/tree/master/prompt_evaluations). 판다스는 검색 지표 → 답변 지표 "평가-개선 루프"(https://www.inflearn.com/course/랭체인으로-만드는-rag-활용-평가) | 평가는 코드 없이도 "표에 실패 사례를 적고 분류하기"로 시작할 수 있어 비개발자에게 번역하기 쉽다 |
| "쓰지 말아야 할 때"를 별도 레슨으로 | Learners School 01(https://wikidocs.net/book/22347), Anthropic "단순한 해법 우선"(https://www.anthropic.com/engineering/building-effective-agents), Contextual Retrieval이 "작은 지식베이스는 RAG 불필요"를 먼저 말함(https://www.anthropic.com/news/contextual-retrieval) | 과용을 막는 판단 훈련. 도구 소개 강의가 놓치는 부분 |
| 프레임워크 없이 먼저 직접 만들기 | Learners School 03은 프레임워크 없이 루프를 구현(https://wikidocs.net/book/22347). Claude Platform 101은 에이전트 루프를 손으로 만든 뒤 Tool Runner로 축약(https://academy.claude.com/courses/claude-platform-101) | 원리 → 추상화 순서. 비개발자용으로는 "화면에서 한 단계씩 손으로 시켜 보기"로 대응 가능 |
| 점진 확장(한 번에 한 모듈 추가) | 테디노트: Naive RAG → 환각 평가 → 웹검색 → 쿼리 재작성 → Agentic → Adaptive(https://www.youtube.com/watch?v=W_uwR_yx4-c). 댓글에 "코드를 몰라도 원리를 알았다"(expert-ko 기록) | "단방향의 한계 → 순환"이라는 서사가 있다 |
| 일관된 예제 도메인 | 빵집 비서 "빵비"가 전 장을 관통(https://wikidocs.net/book/22347) | 매번 새 예제를 이해하는 인지 부담을 줄인다 |
| 이름 붙은 멘탈모델·비유 | MCP = "AI용 USB-C 포트"(https://modelcontextprotocol.io/docs/getting-started/intro), lethal trifecta(https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/), 옵저버빌리티를 자동차 대시보드·택배 추적에 비유(https://wikidocs.net/333798), CLAUDE.md = 알림장/신입 온보딩 문서(https://www.inflearn.com/course/claude-code-basic-ta) | 암기 대신 판단 기준을 남긴다 |
| 권고 vs 보장의 구분 | Claude Code 문서: CLAUDE.md는 권고, 훅·권한은 보장(https://code.claude.com/docs/en/best-practices) | 안전을 "프롬프트로 부탁하기"에서 "구조로 막기"로 옮기는 핵심 전환 |
| 측정 후 최적화 | Cookbook은 에이전트의 통과율 대 작업당 비용을 함께 측정(https://github.com/anthropics/anthropic-cookbook). 캐싱 문서는 숫자를 외우지 말고 개념으로 | 가격은 바뀌어도 방법은 남는다 |
| 체크리스트 + 원칙 문장 | "플레이그라운드에서 몇 번 잘 된 것은 품질 검증이 아니다"(https://tilnote.io/pages/69ea580bac767c324892b3a9), 설계 체크리스트·용어사전·확인문제(https://wikidocs.net/book/22347) | 학습 후 실무에서 꺼내 쓰는 산출물이 된다 |
| 모델 비교 실험 | OpenAI/Gemini/Llama의 tool-calling 성능 비교, few-shot으로 개선(https://www.inflearn.com/course/ai에이전트-구현-rag시스템-랭그래프) | 차이를 눈으로 본다 |
| 짧은 모듈 + 문제 먼저 | Anthropic 서브에이전트 4레슨 45분, 스킬 6레슨 1시간, 시작은 "왜 필요한가"(https://academy.claude.com/courses/introduction-to-subagents) | 고급 주제도 45분~1시간 단위로 쪼갠다 |
| 첫 10분에 결과, 5분 마이크로 프로젝트 | https://fastcampus.co.kr/biz_online_claudecodebible (첫 10분 안에 결과), https://www.inflearn.com/course/mastering-practical-2 (5분 단위 프로젝트, 탐색 → 계획 → 구현 → 검증) | "내 업무와 맞는 하나가 걸린다"는 수강평 |
| 완주 구조 | 완주 시 수강료 100% 환급, 페이스메이커·피어리뷰(https://www.venturesquare.net/1079158/), HF 에이전트 코스 리더보드·인증(https://huggingface.co/learn/agents-course/unit0/introduction) | 장편 강의의 완주율 문제를 구조로 해결 |

### 영상 프레임이 보여준 것(확인된 범위만)
- Karpathy 영상(https://www.youtube.com/watch?v=7xTGNNLPyMI): 7:47 브라우저의 ChatGPT 화면에서 토큰을 시연, 1:21:00경 Human/Assistant 가짜 대화 슬라이드로 환각을 설명, 2:14:00경 교과서 사진(설명문·예제·연습문제) 비유로 강화학습을 설명, 2:50:00경 논문 PDF를 ChatGPT 옆에 띄움. 화자 인셋은 한쪽 구석에 작게 있다. 즉 "추상 개념을 실제 화면과 사진 비유로 바꿔 보여주는" 방식이다. 전사 텍스트는 추출하지 못했고 챕터와 프레임에 의존했다.
- 테디노트 영상(https://www.youtube.com/watch?v=W_uwR_yx4-c): 21:30 부근 프레임에서 강사 얼굴 캠이 우상단에 작게 있는 일반 강의 레이아웃만 확인됐고, 슬라이드/코드 영역은 해상도 제한으로 식별 불가였다. 따라서 이 영상의 시각 기법은 챕터 구성과 댓글로만 추정했다.
- 한계: 이 외 영상(Before/After 화면, 에러 화면 등)의 프레임 분석은 이번 입력에 없다. 추가 라운드가 필요하다.

---

## 4. 학습자 막힘 지점과 오해

### 막힘 지점(증거)
1. 선수지식 벽: 임베딩·코사인 유사도를 모르면 어렵다는 수강평, 유사 함수 차이와 실무 적용 설명이 부족하다는 지적(https://www.inflearn.com/course/랭체인으로-만드는-rag-활용-평가).
2. 환경 구성: 모든 예제를 실행하기 어렵다는 후기(https://www.inflearn.com/course/ai에이전트-구현-rag시스템-랭그래프). "비개발자 대상"을 표방한 Claude Code 강의도 터미널·Node.js·Git부터 시작한다(https://fastcampus.co.kr/b2g_mb_claudeorgauto). 반대로 터미널 없이 데스크톱 앱과 비유로 시작한 강의가 수강평 105개, 4.7을 받았다(https://www.inflearn.com/course/claude-code-basic-ta).
3. 개념 과밀: MCP·Skill·Agent·Plugin을 37분에 몰아 설명(https://www.inflearn.com/course/claude-code-basic-ta). 챕터 하나가 5만 자가 넘는 책도 초심자에게 부담(https://wikidocs.net/333798).
4. 데모 → 프로덕션 격차: "데모까지는 다들 만든다. 왜 거기서 멈추나"(https://brunch.co.kr/@abrahamsong/181), 운영 중 지표 없는 품질 관리의 한계(https://v.daum.net/v/20260524080202035). 두 글 모두 검색 스니펫 수준으로만 읽었다.
5. 복붙으로는 원리가 안 남는다: 프롬프트를 어떻게 직접 쓰는지 알려주지 않아 "10%도 이해 못 했다"는 후기(https://www.inflearn.com/course/learn-claude-faster).
6. 비개발자가 실제로 막히는 곳: 도메인 설정, 실제 데이터 넣기, 결과가 맞는지 판단하기(https://www.gpters.org/news/post/nondeveloper-ai-study-dont-rFK4hzaaGyDxrTC. 저자가 자체 프로그램을 홍보하는 글이라 수치는 자체 보고).
7. 최신성: 인기 강의가 LangChain v0.2~0.3, LangGraph v0.2 기준(https://www.inflearn.com/course/랭체인으로-만드는-rag-활용-평가, https://www.inflearn.com/course/ai에이전트-구현-rag시스템-랭그래프). Claude 3.7/3.6 화면이라 지금 화면과 다르다는 후기(https://www.inflearn.com/course/처음부터-차근차근-클로드ai-입문).

### 흔한 오해
| 오해 | 근거 |
|---|---|
| "RAG를 붙이면 환각이 해결된다" | 운영 품질은 faithfulness·context precision 같은 지표 없이 관리하기 어렵다는 기고(https://v.daum.net/v/20260524080202035). 지표는 검색용과 생성용이 다르다(https://www.mongodb.com/ko-kr/docs/atlas/ai-integrations/langchain/evaluate-rag/) |
| "프롬프트에 적어 두면 안전하다" | 프롬프트·CLAUDE.md는 권고일 뿐 훅·권한이 보장(https://code.claude.com/docs/en/best-practices). 프롬프트 인젝션은 프롬프트로 완전히 막을 수 없다(https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/) |
| "에이전트·멀티에이전트가 항상 더 낫다" | Anthropic은 단순 호출·워크플로우 먼저를 권장(https://www.anthropic.com/engineering/building-effective-agents). 멀티에이전트의 비용 트레이드오프는 읽은 구간에서 다뤄지지 않았다(https://www.anthropic.com/engineering/multi-agent-research-system, 앞부분만 읽음) |
| "일반 지표(범용 메트릭)면 평가 끝" | Hamel은 범용 지표를 비판하고 오류 분석부터 하라고 주장. 다만 의견이 강하다(https://ai.hamel.dev/eval-course) |
| "플레이그라운드에서 잘 되면 품질 검증" | https://tilnote.io/pages/69ea580bac767c324892b3a9 |
| "평균 응답 시간이면 충분" | p95·TTFT 관점이 필요(https://tilnote.io/pages/69ea580bac767c324892b3a9) |
| "프롬프트 캐시는 마지막 호출부터 5분" | 수명은 요청 시작 시점부터 센다는 점이 흔한 오해(https://platform.claude.com/docs/en/build-with-claude/prompt-caching) |
| "MCP 보안 문제를 완벽히 해결" | 마케팅 과장. 같은 강의가 Docker 격리·볼륨 제한을 따로 가르친다는 점이 오히려 한계를 보여준다(https://fastcampus.co.kr/data_online_mcpa2a) |
| "바이브코딩 = AI로 코딩하기" | 코드를 읽지 않고 다 수락하는 것과 검토하며 쓰는 AI 보조 개발은 다르다(https://simonwillison.net/2025/Mar/19/vibe-coding/) |
| "프롬프트 엔지니어링이면 충분" | 창 안에 무엇이 들어가는지(도구·기록·검색 결과)가 문구보다 중요한 쪽으로 재정의 중(https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) |

---

## 5. 흔한 오류·낡은 정보 (facts.md로 교정)

| 소스에서 본 주장 | 문제 | 교정 |
|---|---|---|
| OpenAI Evals API·대시보드를 쓰는 평가 튜토리얼 | 2026-11-30에 종료됐다고 공식 문서가 밝힘. 오늘(2026-12-07)은 이미 종료 후(https://developers.openai.com/api/docs/guides/evals) | 특정 대시보드 대신 이식 가능한 개념과 promptfoo 같은 도구로 가르친다. facts.md에는 이 항목이 없어 이번 입력만으로는 재확인 불가 |
| Contextual Retrieval의 "200k 토큰 이하면 RAG 생략" | 2024-09 기준 수치. 현재 Claude 4종은 컨텍스트 1M 토큰(facts.md 1절, https://platform.claude.com/docs/en/models/overview) | 임계값을 숫자로 외우지 말고 "지식 양, 비용, 정확도를 재서 정한다"로 가르친다. 인용 수치 49%/67%는 2024 환경의 결과라고 표기(https://www.anthropic.com/news/contextual-retrieval) |
| Anthropic 튜토리얼·courses 노트북이 Claude 3 Haiku 기준, prefill 등 구식 기법 | 문서 스스로 현행 문서를 따르라고 경고(https://github.com/anthropics/prompt-eng-interactive-tutorial, https://github.com/anthropics/courses) | 현행 라인업은 Fable 5.2 / Opus 5.5 / Sonnet 5.5 / Haiku 5.5(facts.md 1절). 강의 본문에는 모델명 대신 "상위 모델/소형 모델" 역할로 쓴다(facts.md 19번 정책) |
| Mollick 글의 GPT-5.2/5.3, Opus 4.6, Gemini 3 Pro | 2026-12 기준 낡은 이름(https://www.oneusefulthing.org/p/a-guide-to-which-ai-to-use-in-the) | Models/Apps/Harnesses 틀은 유지하되 모델명은 제거 |
| LangChain 0.2/0.3, LangGraph 0.2, GPT-3.5/GPT-4, Llama3 표기 | 현재는 LangChain 1.x(expert-ko 기록). 테디노트 강의 모델 목록도 구세대(https://fastcampus.co.kr/data_online_teddy) | 버전과 갱신일을 강의에 명시. 개념 중심으로 구성 |
| "Claude Code SDK"라는 이름, Building effective agents의 도구 목록 | 이름이 Claude Code SDK → Agent SDK → Managed Agents로 바뀜(https://code.claude.com/docs/en/agent-sdk/overview, https://www.anthropic.com/engineering/building-effective-agents) | 제품명보다 "직접 만들기 vs 관리형" 선택 기준으로 설명 |
| 시맨틱 캐시 임계값 0.92, "FAQ의 70%를 소형 모델로" | 예시 수치일 뿐(https://www.itworld.co.kr/article/4223082) | 일반화 금지. 배치 할인 약 50%는 OpenAI Batch -50%(facts.md 1절 API 가격 구조)와 일치하지만 제공사별로 확인 |
| 캐시 읽기 단가 예시 | 캐싱 문서는 Sonnet 5.5 캐시 히트가 입력 $2 대비 $0.10(MTok당)이라고 설명(https://platform.claude.com/docs/en/build-with-claude/prompt-caching). facts.md는 Sonnet 5.5 $2/$10(H)만 확인 | 가격이 자주 바뀌므로 "읽기 단가는 입력가의 일부"라는 개념만 가르치고 숫자는 공식 가격표 링크로 |
| "ChatGPT에서 GPT를 만들어 공유하는 실습" | 개인 계정에서는 새 GPT 만들기·게시 불가(facts.md 4절, https://help.openai.com/en/articles/9275245-chatgpt-free-tier-faq) | 프로젝트·스킬 중심으로 교체 |
| MCP 강의(2025-05/06 기준) | MCP 2026-07-28 개정(원격 인증 등)이 나옴(https://wikidocs.net/book/22347, https://modelcontextprotocol.io/docs/getting-started/intro) | 버전 표기와 "스펙 버전을 URL에서 확인" 습관을 가르친다 |
| Lilian Weng "LLM Powered Autonomous Agents" | 2023 AutoGPT 시대, 네이티브 tool-calling 이전(https://lilianweng.github.io/posts/2023-06-23-agent/) | 계획·메모리·도구 3분해만 개념으로 인용 |
| 역할 지정(예: "10년차 마케터") 중심 팁 | 최신 Anthropic 가이드는 명확한 맥락·동기·예시를 강조(https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices, 역할 지정 약화는 https://wikidocs.net/blog/@openwiki/21863/ 의 정리와 일치) | 전문가 단계에서는 맥락 설계 중심으로 |
| "채용 시장 64%/78%/70%" 같은 통계 | 2차 인용, 검증 불가(https://wikidocs.net/blog/@openwiki/21863/) | 사용 금지 |
| "24시간 100명 규모 기업 자동화" 등 마케팅 문구 | 과장. 법무·세금 에이전트의 검증·책임 설명도 약함(https://fastcampus.co.kr/b2g_mb_claudeorgauto) | 한계와 실패 사례를 명시하는 것이 신뢰도 차별점 |
| Langfuse "SDK v5/서버 v4" | 이번 입력에서 독립 확인 불가(https://wikidocs.net/book/18182) | 도구 버전은 쓰지 않는다 |

가격표(Claude/OpenAI)에서 확인된 값: Sonnet 5.5 입력/출력 $2/$10, Opus 5.5 $4/$20, Fable 5.2 $8/$40(facts.md 1절). 강의에는 고정하지 않는다.

---

## 6. 우리 현재 코스와 비교

현재 courses.json은 초급(10강) / 중급(10강) / 고급(8강) 3단계이고 전문가 단계가 없다. 중급·고급은 coming-soon이다(content/courses/courses.json).

### 6-1. 빠진 것(전문가 소스가 공통으로 가르치지만 우리에겐 없음)
| 빠진 주제 | 근거 | 현재 위치 |
|---|---|---|
| 평가(성공 기준, 평가셋, 오류 분석, LLM 심사) | 소스 약 16건이 다룸. Anthropic 문서는 프롬프트보다 먼저 가르치라고 함(https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview) | 중급 5·6강에 루브릭·검증 요청 습관은 있으나 "평가셋·회귀 테스트" 없음. 고급에도 없음 |
| 컨텍스트 엔지니어링(컨텍스트 로트, 압축, 격리) | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | 중급 7강 "긴 대화와 맥락 관리"는 있으나 에이전트 맥락까지는 아님 |
| 워크플로우 vs 에이전트 판단, "쓰지 말아야 할 때" | https://wikidocs.net/book/22347 | 고급 4강 "에이전트 다루기" 한 레슨뿐 |
| 도구·MCP의 보안(lethal trifecta, 최소 권한, 간접 인젝션) | https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/, https://genai.owasp.org/llm-top-10/ | 고급 8강 "비용·보안 관리"에 키 관리 수준으로 압축 |
| 비용 구조(캐싱, 라우팅, 배치, 최악 시나리오) | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | 고급 8강에 한 줄 |
| 관찰성(트레이스 읽기) | https://wikidocs.net/book/18182 | 없음 |
| 위임 후 검증·권고 vs 보장 | https://code.claude.com/docs/en/best-practices | 없음(고급 7강은 코딩 AI 비교) |
| 출시 전 점검, 거버넌스·개인정보 | https://tilnote.io/pages/69ea580bac767c324892b3a9 | 초급 10강의 개인정보는 사용자 관점. 서비스 제공자 관점은 없음 |

### 6-2. 중복
- 고급 8강 "비용·보안 관리"와 전문가용 보안·비용이 겹친다. 고급은 "키를 안전하게"(사용자 관점), 전문가는 "시스템을 설계·검증"(설계자 관점)으로 분리해야 한다.
- 중급 4~6강(자기 검토, 루브릭, 검증 요청)과 전문가 평가가 개념적으로 이어진다. 중복이 아니라 계단이다. 중급은 "내 답을 사람이 검토", 전문가는 "반복 가능한 평가셋으로 검사"로 선을 긋는다.

### 6-3. 우리가 더 잘하는 것
- 쉬운 한국어, 레슨당 6~15분, 레슨마다 퀴즈(2~3개), 목표 한 줄. 경쟁 강의는 40분 설정 강의, 37분 개념 몰아넣기(https://www.inflearn.com/course/처음부터-차근차근-클로드ai-입문, https://www.inflearn.com/course/claude-code-basic-ta)와 대조적이다.
- 초급에서 이미 환각·팩트체크·개인정보를 앞에 둔다. 경쟁 강의는 안전을 뒤쪽 한 차시(5분~14번째 차시)로 미룬다(https://www.inflearn.com/course/처음부터-차근차근-클로드ai-입문, https://invione.com/course/lifelong-education-voucher/1/000000007020).
- 모델명을 본문에 박지 않는 정책(facts.md 19번). 경쟁 강의의 최신성 문제(https://www.inflearn.com/course/처음부터-차근차근-클로드ai-입문)를 피한다.
- 프롬프트 엔지니어링을 도구 사용 경험 뒤에 두는 것은 고학점 강의 경향과 일치(https://www.inflearn.com/course/ai-리터러시-저자직강-모든-직장인이). 우리는 초급 3~6강에서 앞에 두는 점이 다르다. 비개발자에겐 맞다고 본다.

### 6-4. 자르거나 옮길 것
- 고급 7강 "코딩 AI 비교": 도구 순위는 6개월 수명이다(도구 화면 의존 강의는 수명이 6개월 수준이라는 수강평 기반 관찰, https://www.inflearn.com/course/처음부터-차근차근-클로드ai-입문). 비교표 대신 선택 기준 1페이지로 축소.
- 고급 5~6강 바이브코딩·웹사이트는 비개발자 로드맵의 성공 사례와 일치(https://www.gpters.org/news/post/nondeveloper-ai-study-dont-rFK4hzaaGyDxrTC)해 유지하되, 전문가 단계로 올리지 않는다.
- 전문가 단계에 넣지 말 것: LangGraph 노드 코딩, 벡터DB 튜닝, 파인튜닝, FastAPI·Docker·K8s 셀프호스팅(https://wikidocs.net/book/18182 후반, https://wikidocs.net/book/22347 후반). 비개발자 대상 소스 근거가 없고 과하다.

---

## 7. 이 단계 경계 제안

### 7-1. 별도 단계로 둘 가치가 있는가
있다. 단, "개발자 코스"가 아니라 "AI를 업무 시스템으로 설계·검증·운영하고 책임지는 사람"으로 재정의해야 한다.
- 근거 1: 소스 전반의 합의가 "도구 사용 → 만들기 → 평가·보안·운영"이다. UNESCO의 이해 → 적용 → 창작(https://www.unesco.org/en/articles/ai-competency-framework-students)과 AILit의 관계 맺기 → 만들기 → 관리 → 형성(https://ailiteracyframework.org/)이 마지막에 "관리·책임"을 둔다.
- 근거 2: 평가와 보안은 초급 자료에 거의 없고 전문가 자료에만 있다(블로그 종합 인사이트, blogs-guides.json 기록). 한국어 평가 교육은 공급이 부족해 차별화 포인트다(expert-ko 인사이트, 판다스 강의·Langfuse 책 외에 체계적 자료 없음).
- 위험: 근거 자료가 개발자용이라 번역 비용이 크고, 우리 독자가 도달할 비율은 작을 것이다. 따라서 "고급 안에 흡수하는 대안"과 비교해야 한다.

### 7-2. 단계 경계(제안)
| 단계 | 핵심 질문 | 소스 근거 | 이 단계에 넣는 것 |
|---|---|---|---|
| 초급 | AI를 안전하게 쓸 수 있나 | https://academy.claude.com/courses/ai-capabilities-and-limitations | 질문, 다듬기, 파일, 환각, 개인정보 |
| 중급 | 내 일에 안정적으로 쓰나 | https://academy.claude.com/courses/introduction-to-agent-skills | 구조화 프롬프트, 체이닝, 자기 검토, 재사용(프로젝트·스킬) |
| 고급 | 내가 AI를 연결해 만들 수 있나 | https://modelcontextprotocol.io/docs/getting-started/intro | API, 자동화, MCP 개념, 에이전트 맡기기, 바이브코딩, 키 관리(사용자 관점) |
| 전문가 | 만든 것이 믿을 만하고 안전하고 지속 가능한가 | https://wikidocs.net/book/22347, https://tilnote.io/pages/69ea580bac767c324892b3a9 | 평가, 컨텍스트 설계, 워크플로우 vs 에이전트 판단, 도구·MCP 보안, 비용 설계, 트레이스 읽기, 출시 전 점검, 개인정보·저작권 책임 |

- 전문가 앞 단계에서 이미 가르친 것(키 관리, 비용 알림 설정)은 다시 가르치지 않고 "설계자 관점"으로 확장한다.
- 선수 조건 표기: 고급 완주 또는 "API 호출과 자동화 1건 이상 경험"을 레슨 첫 화면에 명시(Learn Prompting의 난이도·읽기 시간 라벨, https://learnprompting.org/docs/basics/introduction 과 Microsoft의 Learn/Build 라벨, https://github.com/microsoft/generative-ai-for-beginners 을 참고).

### 7-3. 전문가 코스 구성안(8~10레슨, 레슨당 10~15분)
1. "만들기 전에 성공 기준 정하기"(SMART 기준, 골든셋 10~20개): https://platform.claude.com/docs/en/test-and-evaluate/develop-tests
2. 오류 분석: 실제 응답 20개를 표에 적고 실패 유형 분류(코드 없이): https://ai.hamel.dev/eval-course
3. 평가 자동화: 규칙 기반 + LLM 심사 2단 구조, 한계(심사자도 틀린다): https://www.gpters.org/dev/post/aiga-mandeun-kontenceu-aiga-pyeonggahanda----2-tier-eval-opik-doib-sarye-RkiLhydr3e4aHy2
4. 워크플로우냐 에이전트냐(쓰지 말아야 할 때 포함): https://www.anthropic.com/engineering/building-effective-agents
5. 컨텍스트 설계(창 안에 무엇을 넣나, 컨텍스트 로트): https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
6. 도구와 MCP의 위험(lethal trifecta, 최소 권한, 간접 인젝션): https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/
7. 비용 설계(캐싱·라우팅·배치 개념, 최악 시나리오 계산, 공식 가격표로 확인): https://platform.claude.com/docs/en/build-with-claude/prompt-caching
8. 트레이스 읽기와 운영 지표(p95, 비용, 실패율): https://wikidocs.net/book/18182
9. 위임 후 검증(권고 vs 보장, 무인 실행 결과 검산): https://code.claude.com/docs/en/best-practices
10. 캡스톤: 내 업무 에이전트를 출시 전 점검표로 심사하고 한 장 설계서로 남기기: https://tilnote.io/pages/69ea580bac767c324892b3a9

### 7-4. 학습 방식 제안
- 한 개의 일관된 예제 업무를 전 레슨에 쓴다(Learners School의 빵집 방식, https://wikidocs.net/book/22347).
- 레슨마다 "하지 말아야 할 때" 박스와 "실패 사례" 한 개를 반드시 넣는다.
- 코드 실습 대신 표·체크리스트·화면 시연 중심. 개발자용 실습(LangGraph 등)은 "참고: 개발자 트랙" 링크로 분리.
- 외부 링크는 정기 점검 대상이다. 이전·개명된 주소가 많다(skilljar → academy.claude.com, docs.anthropic.com → platform.claude.com, ai.google.dev → aistudio.google.com, https://academy.claude.com/courses).

### 7-5. 아직 확인 못 한 것(다음 라운드)
- 한국 개인정보보호법·저작권 관련 전문가 자료는 이번 입력에 없다(거버넌스 항목이 얕다는 뜻).
- n8n·Make 등 노코드 도구의 평가·테스트 방법은 https://learn.n8n.io/ 에서 얇게만 확인.
- 영상 프레임 분석 확대(Before/After 시연, 에러 화면)와 유튜브 개별 영상(조코딩 등)의 정독은 수행되지 않았다.
- 소스 대부분이 skim이므로, 레슨 본문을 쓰기 전에 TOP 10 소스는 전문을 다시 읽고 인용을 확정해야 한다.

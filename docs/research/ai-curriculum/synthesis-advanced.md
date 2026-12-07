# 고급 단계 종합 분석 (프롬핏 AI 학습 코스)

작성일 2026-12-07. 대상: 고급(API·자동화·에이전트·MCP·바이브코딩) 단계.
읽은 자료: `sources/` 5개 파일(advanced-ko-video, advanced-global-video, official-courses-roadmaps, ko-platform-courses, blogs-guides), `facts.md`, `content/courses/courses.json`.
모든 출처 주장 옆에 URL을 붙였다. 개수 집계는 JSON을 직접 세었고, 주제 빈도는 주제 태그와 본문을 수작업으로 센 값이라 +-2 오차가 있다.

## 0. 조사 방법의 한계 (먼저 읽을 것)

- 영상은 다운로드하지 않았고 1초·프레임 단위 분석도 하지 않았다. 원본 JSON에 따르면 한국어 deep 영상은 Chrome에서 자막 앞부분(3~20%)과 3~4개 지점 스크린샷만 봤고, 자막 전문을 100% 읽은 영상은 1편이다 (https://www.youtube.com/watch?v=fkqXQOjj8cA). 해외 영상은 프레임 샘플링이 대부분 실패했고 Anthropic 영상 3컷만 성공했다 (https://www.youtube.com/watch?v=6eBSHbLKuN0).
- 따라서 "화면이 이렇게 보였다"는 서술은 8~10편의 스크린샷 메모에 근거한 잠정 결과다. 나머지 skim 자료는 제목·챕터·조회수·스니펫 수준이다.
- 유료 강의(인프런·패스트캠퍼스)는 공개 커리큘럼과 수강평만 읽었다. 강의 본편은 보지 않았다.

## 1. 소스 개요

### 1.1 규모

| 구분 | 수 |
|---|---|
| 전체 소스 | 210개 (ko-video 48, global-video 49, official 41, ko-platform 36, blogs 36) |
| 한국어 / 영어 | 93 / 117 |
| deep(직접 열어 본문 읽음) / skim(목록·스니펫) | 63 / 147 |
| 레벨 태그 "고급" | 57개 (ko-video 23, global-video 15, official 9, blogs 8, ko-platform 2) |
| 레벨 태그 "전문가" | 8개 / "mixed" 16개 / 중급·초급은 인접 레벨 참고용 |

이 중 고급 주제(MCP·n8n·Make·Apps Script·에이전트·Claude Code/Cowork·바이브코딩)와 직접 관련된 자료는 약 150개다. 직접 읽은(deep) 고급 영상은 한국어 9편, 영어 8편이다.

### 1.2 가장 쓸모 있었던 10개

| # | 소스 | URL | 왜 유용한가 |
|---|---|---|---|
| 1 | Jeff Su, AI Agents Clearly Explained (10분, 591만 조회) | https://www.youtube.com/watch?v=FwOTs4UxQS4 | LLM → 워크플로 → 에이전트 3단계, "결정하는 주체가 사람이냐 AI냐"라는 한 줄 정의. 같은 예시(커피챗 일정)를 끝까지 씀 |
| 2 | Anthropic, Building effective agents | https://www.anthropic.com/research/building-effective-agents | 워크플로 vs 에이전트 구분의 사실상 표준. "단순한 해법 우선, 필요할 때만 복잡도 증가" |
| 3 | Barry Zhang, How We Build Effective Agents | https://www.youtube.com/watch?v=D7_ipDqhtwk | "결정 트리를 그릴 수 있으면 워크플로로 짜라", 비용·오류 위험 체크리스트. 자동화 설계에 바로 적용 가능 |
| 4 | Greg Baugues, MCP 101 for Non-Developers (8분) | https://www.youtube.com/watch?v=dTyGJJSOTJs | 첫 60초 데모, 로컬 vs 원격 서버, 도구 바꿔치기·프롬프트 인젝션 보안까지 포함. 단 요금제 정보는 낡음 |
| 5 | 시민개발자 구씨, MCP써야 진짜 Claude다 | https://www.youtube.com/watch?v=fkqXQOjj8cA | 개념 2분 후 end-to-end 사례 2개. 허용 팝업·오류 후 재시도까지 실제 화면 그대로. 방식은 2025-04 기준이라 구식 |
| 6 | 시민개발자 구씨, 코딩없이 AI 에이전트 n8n | https://www.youtube.com/watch?v=VlsgHC5xkPA | 에이전트를 "두뇌·기억·손발"로 분해, 워크플로 vs 에이전트 선택 기준과 한계를 솔직히 설명 |
| 7 | 조현정, AI자동화학교 23강 | https://www.youtube.com/watch?v=sfEy0HLwVeM | 비개발자용 가장 체계적인 순서(권한→에러→트리거→보안→실무→AI API), 편당 약 10분, API 키를 코드에 넣지 않기 |
| 8 | Anthropic, Claude Agent Skills Explained (3분) | https://www.youtube.com/watch?v=fOxC44g8vig | CLAUDE.md·스킬·MCP·서브에이전트의 역할 구분. "MCP는 데이터에 연결, 스킬은 무엇을 할지 가르친다" |
| 9 | 생존AI, AI 에이전트 어렵게 생각했는데 직접 만들어보니 | https://www.youtube.com/watch?v=fW7axMVPnQQ | 에이전트 = 역할 나눈 채팅창 + 파일로 인수인계. 가장 쉬운 정의이고 "구조 이해용 비유"라는 한계를 먼저 밝힘 |
| 10 | 위키독스 Learners School, AI 에이전트 입문 | https://wikidocs.net/book/22347 | 한국어 에이전트 커리큘럼 중 구조가 가장 좋음("쓰지 말아야 할 때" 독립 레슨, 평가·보안·비용·캡스톤). 단 Python 전제 |

차점: 장피엠 Claude Code 시작 가이드 (https://www.youtube.com/watch?v=C6xlOsQFyOQ), 강슬기 인프런 강의 (https://www.inflearn.com/course/claude-code-basic-ta), Anthropic Academy 서브에이전트·스킬 (https://academy.claude.com/courses/introduction-to-subagents).

## 2. 주제 빈도표

(고급 관련 자료 약 150개 기준, 한 자료가 여러 주제에 중복 집계됨)

| 주제 | 다룬 소스 수(대략) | 대표 출처 |
|---|---|---|
| Claude Code / Cowork (비개발자용 에이전트 도구) | 37 | https://www.youtube.com/watch?v=C6xlOsQFyOQ , https://www.youtube.com/watch?v=jdbOVepEtUE , https://www.inflearn.com/course/temp_342295?cid=342298 |
| MCP (개념·연결·보안) | 28 | https://www.youtube.com/watch?v=46HxP7kO9oY , https://www.youtube.com/watch?v=eT31Ow_ROYk , https://modelcontextprotocol.io/docs/getting-started/intro |
| n8n | 24 | https://www.youtube.com/watch?v=LhHeLQxZMDo , https://www.youtube.com/watch?v=GuaKeDS6UKU , https://www.youtube.com/watch?v=UIf-SlmMays |
| 에이전트 개념 (워크플로 vs 에이전트, 루프, 툴, 메모리) | 20 | https://www.youtube.com/watch?v=FwOTs4UxQS4 , https://www.anthropic.com/research/building-effective-agents |
| Make | 16 | https://www.youtube.com/watch?v=US8B5LxHl7Y , https://www.inflearn.com/course/ai-make-자동화 |
| 서브에이전트·스킬·CLAUDE.md | 14 | https://www.youtube.com/watch?v=2eqPBLgVH0U , https://www.youtube.com/watch?v=fOxC44g8vig |
| 바이브코딩 / AI 앱 제작 | 12 | https://www.youtube.com/watch?v=iLCDSY2XX7E , https://simonwillison.net/2025/Mar/19/vibe-coding/ |
| 보안·비용·평가·검증 | 11 | https://www.youtube.com/watch?v=tK4NQtzfZbM , https://genai.owasp.org/llm-top-10/ , https://hamel.dev/blog/posts/evals/ |
| 컨텍스트 엔지니어링 | 9 | https://www.anthropic.com/research/effective-context-engineering-for-ai-agents , https://roadmap.sh/prompt-engineering |
| RAG(벡터DB·임베딩) | 9 | https://www.youtube.com/watch?v=N6Ual_n9SaQ , https://roadmap.sh/ai-engineer |
| API·키·인증 | 7 | https://academy.claude.com/courses/claude-platform-101 , https://www.youtube.com/watch?v=sfEy0HLwVeM |
| Google Apps Script(시트·폼·캘린더 자동화) | 4 | https://www.youtube.com/watch?v=sfEy0HLwVeM , https://www.youtube.com/watch?v=3r8ZkP6qbyY |
| Zapier | 4 | https://www.youtube.com/watch?v=-leIp449qXA |
| Hooks | 4 | https://www.youtube.com/watch?v=IkaPHiMDazM |
| Codex(OpenAI) | 4 | https://www.youtube.com/watch?v=7XzjQa8z0uc |

관찰: 한국어 자료는 2025 상반기 n8n/Make/MCP에서 2026년 Claude Code·Cowork·서브에이전트·스킬로 무게중심이 이동했다 (https://www.youtube.com/watch?v=2eqPBLgVH0U , https://fastcampus.co.kr/b2g_mb_claudeorgauto). 유료 강의 80% 이상이 Claude 계열 중심이라는 원본 분석도 같다. 반면 우리 현재 코스에는 Claude Code/Cowork, 스킬, 서브에이전트 레슨이 없다 (6절).

### 가르치는 순서 (수렴하는 경로)

1. 개념 지도: LLM → 워크플로 → 에이전트 (https://www.youtube.com/watch?v=FwOTs4UxQS4)
2. 키·권한·인증 (구글 OAuth, 앱 토큰). 먼저 두는 영상은 드물고, 대부분 중간에 막힌 뒤에야 다룸 (https://www.youtube.com/watch?v=VlsgHC5xkPA)
3. 노코드 자동화 첫 작품: 트리거 → 액션 → 조건 분기 → 데이터 매핑 → AI 노드 → 에이전트(도구 연결) (https://www.youtube.com/watch?v=GuaKeDS6UKU)
4. 구글 시트 + Apps Script (https://www.youtube.com/watch?v=sfEy0HLwVeM)
5. MCP/커넥터 (https://www.youtube.com/watch?v=dTyGJJSOTJs)
6. Claude Code/Cowork류 에이전트: 설치 → 프로젝트 = 폴더 → 질문부터 → 계획 요청 → 작은 변경 → Git/되돌리기 → 스킬·서브에이전트·훅 (https://www.youtube.com/watch?v=6eBSHbLKuN0)
7. 안전·비용·평가는 대부분 마지막 또는 생략 (https://www.inflearn.com/course/ai-리터러시-생성형ai-기초지식 만 초반 배치)

공식 로드맵의 순서는 "프롬프트 → 컨텍스트 → 에이전트 → 평가 → 보안"이다 (https://roadmap.sh/prompt-engineering).

## 3. 잘 가르치는 방식

| 기법 | 근거 | 화면에서 확인된 것 |
|---|---|---|
| 결과 먼저, 설명은 나중 (첫 60초 데모) | Baugues는 시간을 모르는 Claude에 datetime 도구를 붙이는 데모로 시작 (https://www.youtube.com/watch?v=dTyGJJSOTJs). 진용성은 완성 비서 "노바" 데모 후 인트로 (https://www.youtube.com/watch?v=LhHeLQxZMDo). 챗대리는 완성 결과 먼저 (https://www.youtube.com/watch?v=US8B5LxHl7Y) | 약 59:00 Telegram 트리거 크리덴셜 화면(Webhook URL, Access Token 입력란), 강사 화면 우하단 |
| 개념은 비유 1~2개로 2분 이내 | USB-C, 식당 주문 (https://wikidocs.net/book/17750), 앱스토어, 마인크래프트 인벤토리 (https://www.youtube.com/watch?v=dTyGJJSOTJs), CLAUDE.md = 알림장 (https://www.inflearn.com/course/claude-code-basic-ta), 에이전트 = 직원 채용·교육·위임 (https://fastcampus.co.kr/b2g_mb_claudeorgauto) | 구씨 영상 1:00 대비 다이어그램: 개발자(코드)→API→서비스 vs AI→MCP→같은 서비스 (https://www.youtube.com/watch?v=fkqXQOjj8cA) |
| 한 편 안에서 하나의 프로젝트를 끝까지 | Kevin Stratvert 쿠키샵 게임 (https://www.youtube.com/watch?v=7XzjQa8z0uc), Metics 일일 브리핑 에이전트 (https://www.youtube.com/watch?v=PfdnYe2690E), 장피엠 논문 번역·블로그 에이전트 2개 (https://www.youtube.com/watch?v=C6xlOsQFyOQ) | n8n 캔버스에 Chat Model/Memory/툴 6개가 부채꼴로 연결된 완성 화면 (https://www.youtube.com/watch?v=VlsgHC5xkPA, 약 20:30) |
| 따라 해 볼 수 있는 자료 제공 | 블루프린트 JSON 임포트 (https://www.youtube.com/watch?v=US8B5LxHl7Y), 교재 코드 복붙 (https://www.youtube.com/watch?v=sfEy0HLwVeM), 프롬프트 전문을 설명란에 (https://www.youtube.com/watch?v=7XzjQa8z0uc), 구글시트 양식 (https://www.youtube.com/watch?v=LhHeLQxZMDo) | Make 시나리오 편집기에서 Google Sheets 모듈 필드에 이전 모듈 출력을 매핑하는 드롭다운 (https://www.youtube.com/watch?v=US8B5LxHl7Y, 약 17:00) |
| 에이전트 선택 기준과 한계를 처음부터 | "정해진 순서면 워크플로, 판단이 필요하면 에이전트. 프롬프트가 불명확하거나 툴이 많으면 실패" (https://www.youtube.com/watch?v=VlsgHC5xkPA), "결정 트리를 그릴 수 있으면 워크플로" (https://www.youtube.com/watch?v=D7_ipDqhtwk), "쓰지 말아야 할 때" 독립 레슨 (https://wikidocs.net/book/22347) | 해당 없음 |
| before/after 대비 시연 | 서브에이전트 없이 만든 To-do vs 서브에이전트로 만든 To-do (https://www.youtube.com/watch?v=2eqPBLgVH0U) | VS Code 분할 화면, 에이전트·스킬 정의 마크다운 파일 트리와 편집창 (약 11:30) |
| 사람이 먼저 검수(human-in-the-loop) 후 자동화 | 체크박스로 선택한 뉴스만 GPT가 글 작성 (https://www.youtube.com/watch?v=US8B5LxHl7Y) | 해당 없음 |
| 첫 10분 성공 경험, 이후 환경 설계 | 패스트캠퍼스 "자동화 맛보기" (https://fastcampus.co.kr/biz_online_claudecodebible) | 해당 없음 |
| 탐색 → 계획 → 구현 → 검증 사이클 | HappyAI 숫자 검산 단계 (https://www.inflearn.com/course/mastering-practical-2), 전현준 구현-평가-설계-개선 (https://fastcampus.co.kr/data_online_agentengineering), 장피엠 Plan Mode 검토 (https://www.youtube.com/watch?v=C6xlOsQFyOQ), Anthropic "처음엔 편집 말고 질문부터, 코드 전에 계획, AI에게 스스로 확인할 수단을 줘라" (https://www.youtube.com/watch?v=6eBSHbLKuN0) | 장피엠 약 17:30 슬라이드 "에이전트가 잘 동작하려면" 체크리스트 3항목 카드 |
| 마이크로 레슨 + 시리즈 | 조현정 편당 약 10분 23강 (https://www.youtube.com/watch?v=sfEy0HLwVeM), Anthropic Academy 서브에이전트 4레슨 45분·스킬 6레슨 1시간 (https://academy.claude.com/courses/introduction-to-subagents , https://academy.claude.com/courses/introduction-to-agent-skills) | 조현정 5:23 좌측 Apps Script 에디터, 우측 드라이브에 시트가 자동 생성되는 분할 화면 |
| 입문 영상과 겹치는 구간 스킵 북마크 | 진용성 (https://www.youtube.com/watch?v=LhHeLQxZMDo) | 해당 없음 |
| 터미널 대신 데스크톱 앱부터 | 강슬기 수강평 105개 4.7 (https://www.inflearn.com/course/claude-code-basic-ta), Codex 앱 (https://www.youtube.com/watch?v=7XzjQa8z0uc) | 해당 없음 |
| 결과 데모형의 약점: 원리가 안 남음 | Neo 90분 강의에서 "프롬프트를 어떻게 쓰는지 몰라 10%도 이해 못 했다" 후기 (https://www.inflearn.com/course/learn-claude-faster) | 해당 없음 |

시사점: 데모형은 동기 부여에 좋지만 원리를 남기려면 "왜 이렇게 구성했는지" 한 줄과 "바꿔 보기 과제"가 붙어야 한다.

## 4. 학습자 막힘 지점과 오해

| 막힘 | 증거 |
|---|---|
| API 키·크레덴셜 발급 | OpenAI 결제 최소 5달러, 구글 OAuth 리다이렉트 URL(셀프호스팅은 로컬호스트 불가, 터널링 필요), Slack 앱 스코프·토큰 (https://www.youtube.com/watch?v=VlsgHC5xkPA , https://www.youtube.com/watch?v=fkqXQOjj8cA) |
| 설정 파일 문법 오류 | Claude Desktop JSON 쉼표·중괄호 오류 (https://www.gpters.org/nocode). 이 방식 자체가 2025-04 기준 (https://www.youtube.com/watch?v=fkqXQOjj8cA) |
| 터미널·Node.js·Git·Docker 설치 | 패스트캠퍼스 조직 자동화는 비개발자 대상이라면서 터미널·Node.js·Git으로 시작 (https://fastcampus.co.kr/b2g_mb_claudeorgauto). 인비온 등은 파이썬 환경 설정이 진입장벽 (https://www.inflearn.com/course/chatgpt-업무효율) |
| 영어 UI, 자막 오인식 | n8n이 "NLN/NA렌"으로 자동 자막에 표기, 번역 강의에서 ChatGPT가 "차트"로 표기 (https://www.youtube.com/watch?v=VlsgHC5xkPA , https://www.udemy.com/course/chatgpt-ai-korean/) |
| 도구 UI 변경으로 따라가기 실패 | MCP 인프런 강의 수강평 "Claude 설정 방식이 바뀌어 초기 설정이 어려웠다" (https://www.inflearn.com/course/누구나-쉽게-배우는-mcp). Claude 입문 강의에 Sonnet 3.7/3.6 화면이라 지금과 다르다는 저평점 후기 (https://www.inflearn.com/course/처음부터-차근차근-클로드ai-입문) |
| 개념 과밀 | MCP·Skill·Agent·Plugin을 37분에 몰아서 설명 (https://www.inflearn.com/course/claude-code-basic-ta). 첫 에이전트 예제가 캘린더+메일+시트 동시 연동이라 난도 높음 (https://www.youtube.com/watch?v=VlsgHC5xkPA) |
| 결과가 맞는지 판단 못 함 | 비개발자 케이스의 막힘: 도메인 설정, 실제 데이터 입력, 정답 판단 (https://www.gpters.org/news/post/nondeveloper-ai-study-dont-rFK4hzaaGyDxrTC) |
| 장편 강의 미완주 | 6시간 n8n (https://www.youtube.com/watch?v=ivx-5gxBmic), 6시간 Claude Code (https://www.youtube.com/watch?v=jdbOVepEtUE). 구조적 해결: 완주 환급·페이스메이커 (https://www.venturesquare.net/1079158/) |

자주 보이는 오해:

- "에이전트 = 무조건 좋은 것, 모든 일에 에이전트." 반례: Anthropic은 단순한 해법 우선을 권한다 (https://www.anthropic.com/research/building-effective-agents).
- "에이전트 = 채팅창 여러 개." 쉬운 비유일 뿐 도구 호출·루프 개념은 빠진다고 강사 스스로 밝힘 (https://www.youtube.com/watch?v=fW7axMVPnQQ).
- "코딩을 몰라도 되니 설정·권한은 신경 안 써도 된다." 권한 승인 화면에서 "안전하지 않음 → 계속"을 눌러야 하는 안내가 보안 개념 없이는 위험을 오해시킬 수 있다 (https://www.youtube.com/watch?v=sfEy0HLwVeM).
- "MCP는 개발자용." 비개발자 수요가 가장 큼: 한국어 MCP vs API 영상 105만 조회 (https://www.youtube.com/watch?v=eT31Ow_ROYk), MCP 개념 57만 (https://www.youtube.com/watch?v=46HxP7kO9oY).
- "한 번 만들면 끝." 이벤트·요금제·UI가 계속 바뀌어 유지보수 필요 (https://www.youtube.com/watch?v=US8B5LxHl7Y 외 2년 전 영상들).
- "프롬프트 10배/100% 자동화" 과장 제목 (https://www.youtube.com/watch?v=SYKUWLSrKWA , https://www.youtube.com/watch?v=6MJ-pmckowQ , https://fastcampus.co.kr/b2g_mb_claudeorgauto "24시간 100명 규모 기업 자동화").

## 5. 흔한 오류·낡은 정보 (facts.md로 교정)

| 소스의 주장 | 문제 | 교정 |
|---|---|---|
| "원격 MCP는 월 $100 Claude Max 필요, ChatGPT는 MCP 미지원" (https://www.youtube.com/watch?v=dTyGJJSOTJs) | 2025-06 기준. 댓글에서도 $20 플랜 가능이라고 정정 | 공식 MCP 소개는 Claude·ChatGPT·VS Code·Cursor 등 지원이라고 적음 (https://modelcontextprotocol.io/docs/getting-started/intro, facts.md 4절 H). Claude 무료 플랜에도 커넥터 포함 (https://claude.com/ko/pricing, facts.md 1절 H). 플랜별 가능 여부는 강의에 박제하지 말고 "확인일"과 함께 쓸 것 |
| "웹 Claude에서는 MCP 사용 불가" (https://www.youtube.com/watch?v=fkqXQOjj8cA) | 현재 사실과 다름 | 같은 가격 페이지의 "커넥터 포함" 근거 (facts.md 1절). 구체 UI 경로는 facts.md 미확인(L)이므로 다음 라운드 재확인 |
| Claude Desktop JSON을 직접 편집 + Node.js 설치가 MCP 연결의 기본 (https://www.youtube.com/watch?v=fkqXQOjj8cA , https://wikidocs.net/book/17750) | 2026년 비개발자 표준은 커넥터(원격 MCP, URL 등록)로 이동했다고 원본 분석이 지적. 이 부분은 facts.md로 직접 확인되지 않음(M) | 커넥터부터 가르치고 JSON 편집은 "개발자용 선택" 박스로 격하. 커넥터 UI는 로그인 화면으로 재확인 필요 |
| Slack/Puppeteer 레퍼런스 MCP 서버 사용 (https://www.youtube.com/watch?v=fkqXQOjj8cA) | 공식 저장소에서 보관(archived)되었을 가능성 | facts.md 미확인(L). 특정 서버명을 강의에 고정하지 말 것 |
| OpenAI 데이터 공유 시 일일 무료 토큰 이벤트, GPT-4.1-mini 선택 (https://www.youtube.com/watch?v=VlsgHC5xkPA) | 시점 한정 이벤트. 데이터 공유 옵트인이라 개인정보 관점에서 주의 | API 입출력은 기본적으로 학습에서 제외 (facts.md 2절 H). 현재 모델·가격은 역할 이름으로만 (facts.md 1·19번) |
| "Make 요금제/크레딧, X·LinkedIn 연동" 영상 시점 값 (https://www.youtube.com/watch?v=US8B5LxHl7Y) | 2025-01 영상 | facts.md는 n8n·Make·Zapier 가격·무료 한도를 읽지 못함(확인 못 한 항목). 가격을 쓰지 말고 "공식 가격 페이지 확인"으로 안내 |
| "n8n 연동 약 500개" (https://www.youtube.com/watch?v=LhHeLQxZMDo) | 시점 의존 수치 | 숫자 삭제 |
| 내 GPT 만들기, GPTs 실습 (https://www.inflearn.com/course/ai-리터러시-생성형ai-기초지식 , https://invione.com/course/lifelong-education-voucher/1/000000007020) | 개인 ChatGPT 계정은 새 GPT 만들기·게시 불가 | facts.md 4절 H: 만들기는 Business/Enterprise/Edu만. 고급 자동화 설명에서도 "GPTs로 자동화"를 쓰지 말 것 |
| Gemini "Gems 비서 만들기" (https://www.inflearn.com/course/ai-cheat-key-gemini) | 2026-11부터 개인 계정 Gem이 스킬로 자동 전환 | facts.md 4절 H (https://support.google.com/gemini/answer/15146780?hl=ko). "스킬"로 표기 |
| 구글 "바드(Bard)" 표기 (https://dnublog.co.kr/2025/09/20/디지털배움터-디지털교육-교육과정과-신청방법-3분정리/) | 이미 Gemini로 개편 | 표기 삭제 |
| Mollick 가이드의 모델명 GPT-5.2/5.3, Opus 4.6, Gemini 3 Pro (https://www.oneusefulthing.org/p/a-guide-to-which-ai-to-use-in-the) | 2026-12 기준 낡음 | 현재 라인업은 facts.md 1절(Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5 등). 모델명은 본문에 박지 않는다(facts.md 19번) |
| Anthropic 프롬프트 튜토리얼이 Claude 3 Haiku 기준 (https://github.com/anthropics/prompt-eng-interactive-tutorial) | 문서가 스스로 경고 | 원리 중심으로만 인용 |
| 공식 에이전트 글의 도구 목록 (https://www.anthropic.com/research/building-effective-agents) | 글 스스로 "2024-12 이후 도구 환경이 크게 바뀌었다" 명시 | 개념(워크플로 vs 에이전트)만 사용 |
| 영상 제목의 "2027 풀버전" 연도 표기 (https://www.youtube.com/watch?v=eKasugoHjj4 , https://www.youtube.com/watch?v=BpOsHF5Oj_I) | 정확성 불명확, 마케팅 표현 | 인용 시 제외 또는 날짜 직접 확인 |
| "Claude Code는 유료 계정 필요" (https://www.youtube.com/watch?v=C6xlOsQFyOQ) | 맞음 | facts.md 1절: Claude Code는 유료. 고급 코스 사전 안내에 "유료 필요 기능" 표시 |

기타 주의: 마케팅성 통계(채용 64%·78%·70%, 8,000명 참가, 4.8점 등)는 2차 인용 또는 자기 보고라 복사하지 않는다 (https://wikidocs.net/blog/@openwiki/21863/ , https://www.gpters.org/news/post/nondeveloper-ai-study-dont-rFK4hzaaGyDxrTC).

## 6. 현재 코스와 비교

현재 고급 코스(8강, 약 93분, 강의당 2문제): API 첫걸음 / 자동화 연결 / MCP 이해하기 / 에이전트 다루기 / 바이브코딩 입문 / 웹사이트 만들기 / 코딩 AI 비교 / 비용·보안 관리 (content/courses/courses.json). 상태 coming-soon.

### 6.1 빈 곳 (소스에는 있고 우리에는 없음)

| 빈 곳 | 근거 |
|---|---|
| 개념 지도: 워크플로 vs 에이전트 선택 기준 ("에이전트 다루기"에 흡수돼 있음, 별도 선행 레슨 없음) | https://www.youtube.com/watch?v=FwOTs4UxQS4 , https://www.youtube.com/watch?v=D7_ipDqhtwk , https://wikidocs.net/book/22347 |
| 키·토큰·OAuth·권한 개념을 맨 앞에 (우리는 마지막 "비용·보안") | 가장 큰 막힘 (4절). 조현정 보안 레슨 (https://www.youtube.com/watch?v=sfEy0HLwVeM) |
| 구글 시트 + Apps Script (한국 비개발자 수요 큼, 45만 조회) | https://www.youtube.com/watch?v=vCMYu2T5B4c , https://www.youtube.com/watch?v=sfEy0HLwVeM |
| Claude Code/Cowork류 "일 맡기기"와 CLAUDE.md·스킬·서브에이전트·훅 | 가장 많은 자료(37개)와 최다 조회. 우리 현재 코스에 없음 |
| 검증·평가 습관 (결과 숫자 검산, 완료 기준, 사람 검수) | https://www.inflearn.com/course/mastering-practical-2 , https://www.youtube.com/watch?v=6eBSHbLKuN0 |
| 컨텍스트 관리 (긴 작업·서브에이전트로 컨텍스트 분리) | https://academy.claude.com/courses/introduction-to-subagents , https://www.anthropic.com/research/effective-context-engineering-for-ai-agents |
| 프롬프트 인젝션, 신뢰할 수 없는 MCP 서버, 자동 발행 전 검수 | https://www.youtube.com/watch?v=dTyGJJSOTJs , https://genai.owasp.org/llm-top-10/ |
| PRD(무엇을 만들지 먼저 글로 정의) | https://www.youtube.com/watch?v=iLCDSY2XX7E |
| 용어집 (영문 표기 + 한글 발음 + 한 줄 정의) | 자막 오인식이 흔함 (4절) |
| 도구 비교(Zapier/Make/n8n) 한 레슨, 락인 방지 | 원본 분석 제안 + https://www.youtube.com/watch?v=KujxvYMwvus |

### 6.2 겹침 / 자르기 후보

- "바이브코딩 입문" + "웹사이트 만들기" + "코딩 AI 비교" 3강(37분)이 8강의 약 40%를 차지한다. 소스에서 비개발자 에이전트 수요의 중심은 "웹사이트 제작"보다 "업무 자동화·에이전트"다. 웹사이트 제작은 GPTers 사례처럼 실제 수요가 있으므로(https://www.gpters.org/news/post/nondeveloper-ai-study-dont-rFK4hzaaGyDxrTC) 완전 삭제보다 선택 트랙으로 옮긴다.
- "코딩 AI 비교"는 가장 빨리 낡는다. 수강평에서 화면 중심 강의는 수명 6개월 수준이라고 나타남 (https://www.inflearn.com/course/처음부터-차근차근-클로드ai-입문). 독립 레슨보다 "고르는 기준 5가지 + 확인일 표기 표"로 축소해 부록화.
- 후반 개발 프로젝트(Supabase, Vercel, RAG 챗봇, 크롬 확장)는 "문과 직장인" 포지션과 불일치라는 평가가 있다 (https://fastcampus.co.kr/biz_online_claudecodebible). 고급에 넣지 말고 전문가로.

### 6.3 우리가 더 잘하는 점 / 유지할 점

- 8강, 레슨당 10~15분 구조는 마이크로 레슨 경향(조현정 10분, Anthropic Academy 45분~1시간 모듈)과 맞다.
- 초급·중급에서 이미 환각·팩트체크·개인정보를 다루므로 고급에서 "보안·검증" 근거를 이어 쓸 수 있다. 시장 강의는 이를 대부분 후반 5분이나 한 차시로 밀어 둔다 (ko-platform 분석, https://invione.com/course/lifelong-education-voucher/1/000000007020). 이 부분을 앞당기면 차별화된다.
- 레슨마다 목표(goal) 한 문장과 퀴즈 개수를 명시한 구조는 유지한다. 공식 튜토리얼의 "레슨+연습+정답" 구조(https://github.com/anthropics/prompt-eng-interactive-tutorial)에 맞춰 "바꿔 보기 과제"를 더하면 된다.
- 현재 목표 문구 "코딩 없이 웹사이트"를 앞세우는 것은 시장 과장 표현(100% 자동화 등)보다 정직하지만, 고급 코스 outcomes가 3개로 얇다. 아래 7.3의 안으로 보강한다.

## 7. 이 단계 경계 제안

### 7.1 고급이 별도로 있어야 하는가

있어야 한다. 근거: (a) 소스가 중급(프롬프트 기법·재사용)과 고급(연결·자동화·에이전트)을 실제로 갈라 놓는다. Anthropic 튜토리얼은 구조·명확·역할 → 데이터 분리·서식·예시 → 환각·복합 프롬프트로 나뉘고 (https://github.com/anthropics/prompt-eng-interactive-tutorial), Anthropic Academy도 제품 심화(서브에이전트·스킬·MCP)를 별도 트랙으로 둔다 (https://academy.claude.com/courses). (b) 고급 단계의 학습 장벽(키·권한·설치)이 질적으로 다르다. (c) UNESCO(이해/적용/창작)와 AILit(관계 맺기/만들기/관리/형성)가 모두 "쓰기 → 만들기 → 책임·형성"으로 진행하므로 고급 = "만들기·연결", 전문가 = "평가·거버넌스·설계"로 대응된다 (https://www.unesco.org/en/articles/ai-competency-framework-students , https://ailiteracyframework.org/).

단, 이름과 범위를 좁힌다. 제안: **고급 = "AI에게 일을 맡기는 시스템 만들기" (연결 → 자동화 → 에이전트 → 안전 운영)**.

### 7.2 이전/다음 단계와의 경계

| 주제 | 위치 | 이유 |
|---|---|---|
| 프롬프트 뼈대, 체이닝, 자기 검토, 루브릭 | 중급 (현재 위치 유지) | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview |
| 프로젝트·스킬·지침 (ChatGPT·Claude·Gemini) | 중급 | facts.md 17번: GPTs 새로 만들기 불가, Gem은 스킬로 전환 |
| "스킬 재사용"의 개발자 확장(SKILL.md 작성, 서브에이전트 정의, 훅) | 고급 후반 (Claude Code/Cowork 맥락). 단, 중급 스킬 개념을 전제 | https://academy.claude.com/courses/introduction-to-agent-skills |
| 키·권한·OAuth 개념, 워크플로 vs 에이전트, 노코드 자동화, Apps Script, MCP/커넥터, 에이전트 첫 제작, 안전·비용 | 고급 | 2·4절 |
| 바이브코딩·웹사이트 | 고급 선택 트랙 (필수 아님) | 6.2 |
| 평가 세트, LLM 판정, 회귀 테스트, 관측, RAG 구축, 멀티에이전트 지휘, 프롬프트 인젝션 방어 설계, OWASP LLM 리스크 | 전문가 | https://roadmap.sh/prompt-engineering , https://hamel.dev/blog/posts/evals/ , https://genai.owasp.org/llm-top-10/ , https://fastcampus.co.kr/data_online_agentengineering |
| 조직 단위 거버넌스, 법무·세무 에이전트의 책임 | 전문가 | https://fastcampus.co.kr/b2g_mb_claudeorgauto 은 이를 약하게 다룸 |

### 7.3 고급 코스 개편안 (10강, 레슨당 8~15분)

| # | 제목 | 핵심 목표 | 소스 근거 |
|---|---|---|---|
| 1 | 내 일을 AI에게 맡기는 3단계 | LLM·워크플로·에이전트 구분, "결정 트리를 그릴 수 있으면 워크플로" | https://www.youtube.com/watch?v=FwOTs4UxQS4 , https://www.youtube.com/watch?v=D7_ipDqhtwk |
| 2 | 키·토큰·권한 (먼저 배우는 안전) | API 키는 비밀번호와 같다, 최소 권한, 코드·채팅에 붙이지 않기, 결제 한도 설정 | https://www.youtube.com/watch?v=sfEy0HLwVeM |
| 3 | API 첫걸음 (원리) | 요청·응답, 토큰 과금(입력/출력 분리) 구조. 숫자 고정 금지 | facts.md 1절 19번 |
| 4 | 노코드 첫 자동화 | 트리거 → 액션 → 조건 → 데이터 매핑, 테스트 데이터 고정, 사람 검수 단계. n8n·Make·Zapier 중 하나로 실습, 비교는 표로 | https://www.youtube.com/watch?v=GuaKeDS6UKU , https://www.youtube.com/watch?v=US8B5LxHl7Y |
| 5 | 구글 시트·Apps Script 자동화 | 복붙 코드, 권한 승인 화면 읽는 법(내가 만든 코드만), 트리거 | https://www.youtube.com/watch?v=sfEy0HLwVeM |
| 6 | MCP·커넥터 | 앱스토어/USB-C 비유, 원격 커넥터부터, 연결 전 체크리스트(신뢰·권한·프롬프트 인젝션) | https://www.youtube.com/watch?v=dTyGJJSOTJs , https://modelcontextprotocol.io/docs/getting-started/intro |
| 7 | 에이전트 만들기: 두뇌·기억·손발 | 목표·툴·시스템 프롬프트, 한계(툴 과다, 불명확 프롬프트) | https://www.youtube.com/watch?v=VlsgHC5xkPA |
| 8 | 코워크·Claude Code류로 폴더 일 맡기기 | 프로젝트=폴더, 질문 먼저 → 계획 → 작은 변경 → 되돌리기, 설계서(CLAUDE.md=알림장), 스킬·서브에이전트 개념 | https://www.youtube.com/watch?v=C6xlOsQFyOQ , https://www.youtube.com/watch?v=fOxC44g8vig |
| 9 | 맡긴 뒤 검증하기 | 완료 기준·검산·로그 확인, 컨텍스트가 길어지면 나누기, 사람 승인 지점 | https://www.inflearn.com/course/mastering-practical-2 , https://academy.claude.com/courses/claude-code-in-action |
| 10 | 운영: 비용·보안·유지보수 | 비용 한도, 개인정보·회사 정보 경계, 도구가 바뀔 때 점검, 자동 발행 위험 | https://www.youtube.com/watch?v=tK4NQtzfZbM , https://www.youtube.com/watch?v=US8B5LxHl7Y |
| 선택 | 바이브코딩 입문·웹사이트 만들기 (PRD 먼저, 보안 점검 포함) | 선택 트랙으로 분리. 코딩 AI 비교는 "고르는 기준" 부록 | https://www.youtube.com/watch?v=iLCDSY2XX7E , https://www.youtube.com/watch?v=tK4NQtzfZbM |

### 7.4 학습 방식 변경 제안

1. **결과 먼저, 원리는 바로 뒤**: 각 레슨 첫 화면에 "완성 장면"(작동하는 캡처 또는 짧은 영상)을 놓고 2분 이내 비유를 붙인다 (3절).
2. **실패·한계 상자를 레슨마다**: "이럴 때는 쓰지 마세요"(wikidocs 에이전트 입문 방식)와 "여기서 막히면"(키 오류, 권한 오류) 상자.
3. **따라 해 볼 자료를 내장**: 프롬프트 전문, 템플릿 JSON, 시트 양식을 복사 버튼으로 제공(블루프린트·교재 방식).
4. **도구 의존 부분은 갱신 가능한 모듈로 분리**: 개념(트리거, 아이템, 자격증명, 커넥터)은 본문, 클릭 순서는 "확인일 표기" 박스(공식 문서 링크)로 분리. 도구 UI·요금제는 몇 달 만에 바뀌어 영상·강의가 노후화된다 (https://www.inflearn.com/course/누구나-쉽게-배우는-mcp).
5. **난이도·소요 시간 표시와 배치 퀴즈**: Learn Prompting의 난이도·읽기 시간 (https://learnprompting.org/docs/introduction), Claude Academy의 진단 퀴즈 (https://academy.claude.com/), Microsoft의 Learn/Build 라벨 (https://github.com/microsoft/generative-ai-for-beginners).
6. **용어집**: 영문 표기 + 한글 발음 + 한 줄 정의(n8n, MCP, OAuth, 크레덴셜).
7. **수료 과제로 "내 업무 자동화 1건"**: 전/후 소요 시간 기록 (https://wikidocs.net/blog/@openwiki/21863/ 의 before/after 시간 측정 권장), Google AI Certificate의 포트폴리오 방식 (https://grow.google/ai-professional/).
8. **환경 장벽 낮추기**: 터미널 없는 앱 기반 시작(코워크·데스크톱)을 기본 경로로, CLI는 선택. 유료 플랜이 필요한 기능은 레슨 상단에 표시.

## 8. 남은 불확실성 (다음 라운드 확인 필요)

- Claude 커넥터/원격 MCP의 현재 UI 경로와 플랜별 가능 여부 (facts.md는 가격표 수준만 확인).
- Slack·Puppeteer 레퍼런스 MCP 서버 보관 여부.
- n8n·Make·Zapier 가격·무료 한도 (facts.md 확인 못 한 항목).
- ChatGPT Work/dot, Claude Cowork, Gemini 태스크 모드 같은 에이전트 기능 정의 문서 (facts.md 4절 L). 고급 레슨 8번에 쓰려면 먼저 공식 문서로 확인.
- 프레임 단위 영상 분석은 이번에 하지 못했다. 필요하면 별도 단계에서 상위 5편(1.2절 1·3·5·6·7번)만 정밀 분석 권장.

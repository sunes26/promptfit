# 팩트 기준선 (Fact Baseline) — 2026-12-07

공식 페이지를 Chrome에서 직접 읽고 확인한 값만 적었다. 신뢰도: H=공식 페이지 본문 직접 확인, M=페이지 간 표기 불일치 또는 간접 확인, L=미확인(추정 금지, 재확인 필요).
모델 이름은 몇 주 단위로 바뀐다. 강의 본문에는 모델명을 박지 말고 "무료 기본 모델 / 유료 상위 모델"처럼 역할로 쓰고, 이 표는 분기마다 갱신할 것.

## 1. 현재 모델 / 요금제

| 주장 | 확인된 값 | 출처 | 확인일 | 신뢰도 |
|---|---|---|---|---|
| ChatGPT 무료 기본 모델 | 도움말은 Free 기본이 GPT-5.6 Luna, 어려운 질문은 "Think" 선택(웹: 입력창 Think, 모바일: + 메뉴 "Think harder"). 가격 페이지는 Free에 "GPT-6" 표기 → 두 페이지 불일치 | https://help.openai.com/en/articles/9275245-chatgpt-free-tier-faq , https://help.openai.com/en/articles/20001354-gpt-6-and-other-models-in-chatgpt , https://chatgpt.com/ko-KR/pricing/ | 2026-12-07 | M |
| ChatGPT 유료 상위 모델 | Plus: GPT-6(GPT-6 Sol 기반, 사고 단계 Medium·High). Extra High·Pro는 Pro 이상. GPT-6 Pro는 Pro $100/$200, Business, Enterprise | 위 모델 도움말 | 2026-12-07 | H |
| ChatGPT 플랜 구성 | Free / Go / Plus / Pro(3개 사용량 등급) / Business / Enterprise. Go·Free에 광고가 나올 수 있음(국가별) | https://chatgpt.com/ko-KR/pricing/ , Free FAQ | 2026-12-07 | H |
| ChatGPT 월 가격(Go/Plus/Pro) | 가격 페이지 텍스트에서 금액 추출 안 됨. 강의에 금액을 쓰지 말고 "무료/유료" 구분만 쓸 것 | https://chatgpt.com/ko-KR/pricing/ | 2026-12-07 | L |
| ChatGPT 무료 사용량 | 일상 텍스트 대화 무제한(악용 방지 제한 있음). 이미지 생성·데이터 분석·파일 업로드·음성은 별도 한도. Library 512MB | Free FAQ | 2026-12-07 | H |
| Claude 현재 라인업 | 플래그십 Fable 5.2(API id claude-fable-5-2), Opus 5.5, Sonnet 5.5, Haiku 5.5. 전부 컨텍스트 1M 토큰, 최대 출력 128K | https://platform.claude.com/docs/en/models/overview | 2026-12-07 | H |
| Claude 무료 플랜 | $0. 5시간 단위 + 주간 한도(고정 메시지 수 없음). 모델은 Sonnet·Haiku(Opus·Fable 없음). 웹 검색, 파일 생성·코드 실행, 메모리, 커넥터, 아티팩트, Skills, 프로젝트 최대 5개, 시크릿(incognito) 채팅 포함. 리서치·Claude Code·과거 채팅 검색은 유료 | https://claude.com/ko/pricing , https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context | 2026-12-07 | H |
| Claude 유료 플랜 | Pro $17/월(연간 결제 시, 선불 $200) 또는 월 결제 $20. Max $100(Pro의 5배). Ultra $200(Pro 주간 10배, 5시간 제한 없음). Fable은 Pro에서는 사용 크레딧 결제, Max·Ultra는 주간 한도 최대 50%까지 포함 | https://claude.com/ko/pricing , https://support.claude.com/en/articles/15424964-claude-fable-models-on-your-plan | 2026-12-07 | H |
| Gemini 모델·플랜(한국) | 무료 ₩0: Auto 모델 선택, Gemini 4 Hydrogen 포함, 이미지 생성, Deep Research, Gemini Live, Canvas, Skills, 15GB. AI Plus ₩7,500/월(무료의 2배 사용량), AI Pro(무료의 4배, Gemini 4 Neon·5TB), AI Ultra ₩119,000/월부터(Pro의 5배; ₩300,000은 20배). 사용량 한도는 5시간마다 새로고침, 주간 한도 | https://gemini.google/kr/subscriptions/?hl=ko | 2026-12-07 | H(가격·플랜) / M(모델명: 다른 지역 페이지는 3.1 Pro 등 구표기) |
| API 가격 구조 | 토큰 단위 과금(입력/출력 분리, 100만 토큰당). Anthropic: Fable 5.2 $8/$40, Opus 5.5 $4/$20, Sonnet 5.5 $2/$10, Haiku 5.5 $0.10부터/$0.50부터. OpenAI: GPT-6.2 Astra $8/$40, Sol $2/$10, GPT-6.1 Terra $1/$5, GPT-6 Luna $0.10/$0.50, Batch -50%, 캐시 입력 할인 | https://platform.claude.com/docs/en/models/overview , https://openai.com/ko-KR/business/pricing/#api | 2026-12-07 | H |

## 2. 데이터 학습·개인정보 설정

| 주장 | 확인된 값 | 출처 | 확인일 | 신뢰도 |
|---|---|---|---|---|
| ChatGPT 학습 끄기 | 개인 Free/Plus/Pro는 기본 켜짐. 프로필 메뉴 → Settings → Data controls → "Improve the model for everyone" 끄기. 로그인 전에도 설정 가능(브라우저에 저장). 끄면 채팅 기록은 유지됨. 엄지(피드백)를 누르면 그 대화 전체가 학습에 쓰일 수 있음 | https://help.openai.com/en/articles/7730893-data-controls-in-chatgpt | 2026-12-07 | H(영문 라벨) / L(한국어 UI 라벨) |
| ChatGPT 임시 채팅 | 기록·메모리에 남지 않고 학습에 쓰이지 않음. 안전 목적으로 최대 30일 보관될 수 있음 | 같은 문서 | 2026-12-07 | H |
| Claude 학습 끄기 | 웹: 이름 → Settings → Privacy → "Help improve our AI models" 토글. 끄면 새 대화는 이후 학습에 안 씀(이미 시작된 학습·이미 학습된 모델에는 남음). 안전 분류기에 걸린 대화는 예외. Incognito 채팅은 설정과 무관하게 학습 제외. 엄지 피드백은 대화 전체를 최대 5년 보관 | https://privacy.claude.com/en/articles/12109829-how-do-i-change-my-model-improvement-privacy-settings , https://privacy.claude.com/en/articles/10023580-is-my-data-used-for-model-training | 2026-12-07 | H |
| Gemini 학습 끄기 | gemini.google.com 하단 "설정 및 도움말" → "기록". 18세 이상 기록 기본 켜짐. 학습 허용 설정은 "텍스트 및 업로드한 파일을 포함한 채팅 콘텐츠"(기본 켜짐, 기록이 켜져 있어야 설정 가능). "오디오와 Gemini Live 동영상·화면 공유"는 기본 꺼짐. 기록을 끄면 대화가 약 2개월 계정에 남지만 기록에는 안 보임. 자동 삭제 기본 18개월(3/18/36개월 선택). 검토를 거친 대화는 삭제해도 최대 3년 보관 | https://support.google.com/gemini/answer/13278892?hl=ko , https://support.google.com/gemini/answer/13594961?hl=ko | 2026-12-07 | H(기록 메뉴·2개월·18개월) / M(3년: 요약 도구 경유) |
| 유료/업무용 계정 | ChatGPT Business·Enterprise·Edu는 기본적으로 학습에 안 씀. API 입출력도 기본 학습 제외. Claude Team·Enterprise·API는 별도 정책 | Data controls, Claude privacy | 2026-12-07 | H |

## 3. 파일·이미지 업로드

| 주장 | 확인된 값 | 출처 | 확인일 | 신뢰도 |
|---|---|---|---|---|
| ChatGPT 파일 | 웹: 메시지 상자의 + → "Add photos & files". Free도 문서·표·발표자료·이미지 업로드 가능(플랜별 한도). 문서·발표자료 파일당 512MB, 텍스트 파일 파일당 200만 토큰, 이미지 20MB, 표 약 50MB. 3시간에 80개, **Free는 하루 3개**. 오디오 업로드는 Free 불가. .gdoc는 PDF/DOCX로 내보낸 뒤 업로드 | https://help.openai.com/en/articles/8555545-uploading-files-and-audio-to-chatgpt | 2026-12-07 | H |
| Claude 파일 | + → "Add files or photos". PDF·DOCX·CSV·TXT·HTML·ODT·RTF·EPUB·JSON·XLSX(XLSX는 코드 실행 켜야 함), 이미지 JPEG·PNG·GIF·WebP. 채팅당 20개, 파일당 500MB, 이미지 8000x8000px, PDF 1000쪽. 100쪽 이하 PDF는 그림·차트도 분석, 101~1000쪽은 텍스트만. 프로젝트 파일은 개당 30MB | https://support.claude.com/en/articles/8241126-upload-files-to-claude | 2026-12-07 | H |
| Gemini 파일 | 하단 "파일 추가" → "파일 업로드". 프롬프트당 최대 10개(상황에 따라), 동영상 2GB·그 외 100MB, 동영상 합계 5분(Pro/Ultra는 1시간), 오디오 10분(Pro/Ultra 3시간). 한도를 늘리려면 Google AI 요금제 | https://support.google.com/gemini/answer/14903178?hl=ko | 2026-12-07 | H |

## 4. 기능: 프로젝트·GPTs·Gems·스킬·메모리·딥리서치·에이전트·MCP

| 주장 | 확인된 값 | 출처 | 확인일 | 신뢰도 |
|---|---|---|---|---|
| ChatGPT GPTs | **개인 계정(Free/Go/Plus/Pro)에서는 새 GPT 만들기·게시 불가.** 기존 GPT는 사용 가능, 만들기는 Business/Enterprise/Edu만 | Free FAQ | 2026-12-07 | H |
| ChatGPT 프로젝트 | 채팅·파일·지침을 묶음. 웹에서 사이드바 Projects의 + → 새 프로젝트, 지침은 프로젝트 설정의 Instructions. 개인 맞춤 지침보다 우선. Google Drive·Slack 링크를 소스로 추가 가능. Plus 이상 기능으로 표기됨(가격표) | https://help.openai.com/en/articles/10169521-projects-in-chatgpt , 가격 페이지 | 2026-12-07 | H |
| ChatGPT 메모리 | 설정 → Personalization → Memory. 메모리 끄기는 과거 채팅 삭제가 아님. 메모리 요약에서 "Delete and turn off memory" 가능. Free는 "제한적" | https://help.openai.com/en/articles/8590148-memory-in-chatgpt | 2026-12-07 | H |
| ChatGPT 딥리서치 | 웹·업로드 파일·연결 앱을 쓰는 보고서형 리서치. 계획 검토·수정 후 실행, 출처 링크 포함. 시작: 입력창 + 메뉴 "Deep research"(또는 /Deepresearch). Free는 제한적 | https://help.openai.com/en/articles/10500283-deep-research-in-chatgpt | 2026-12-07 | H |
| ChatGPT 에이전트형 | 도움말에 "Work in ChatGPT"(별도 모델 선택·한도), Codex, Pro의 "dot"(상시 에이전트)이 있음. 정의 문서는 못 읽음 → 초급엔 이름 언급 금지 | 모델 도움말, 가격 페이지 | 2026-12-07 | L |
| Claude 프로젝트·Skills | 프로젝트: Free 최대 5개, 유료 더 많이. Skills: Free 포함 모든 플랜, 코드 실행 켜져 있어야 함. 지침·스크립트·자료 폴더를 Claude가 필요할 때 불러옴. Markdown 지침만으로도 만들 수 있음 | https://claude.com/ko/pricing , https://support.claude.com/en/articles/12512176-what-are-skills | 2026-12-07 | H |
| Claude 메모리·검색 | 메모리는 Free 포함. 과거 채팅 검색은 유료만, 기본 켜짐, 설정 > Your Claude에서 끔. Incognito는 채팅창 오른쪽 위 유령 아이콘(프로젝트 밖) | https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context | 2026-12-07 | H |
| Gemini Gems → 스킬 | **2026년 11월부터 개인 Google 계정의 Gem이 사라지고 스킬로 자동 전환**. 중급 코스에서 "Gems" 대신 "스킬" 사용 | https://support.google.com/gemini/answer/15146780?hl=ko | 2026-12-07 | H |
| Gemini 연결 앱·에이전트 | 개인정보 허브에 태스크 모드, 원격 브라우저, 화면 자동화, 에이전트 통화, Chrome의 Gemini, Notebooks, 다른 AI에서 메모리·채팅 가져오기 항목 존재 | https://support.google.com/gemini/answer/13594961?hl=ko | 2026-12-07 | M(목차만) |
| MCP 기본 | 오픈소스 표준. AI 앱을 외부 데이터·도구·워크플로에 연결. "AI용 USB-C 포트" 비유가 공식 소개문. Claude·ChatGPT·VS Code·Cursor 등이 지원 | https://modelcontextprotocol.io/docs/getting-started/intro | 2026-12-07 | H |
| 한국어·국가 가용성 | Claude·ChatGPT·Gemini 공식 요금제 페이지가 한국어/한국 가격(Gemini ₩)으로 제공됨. 한국어 UI에서도 Claude 개인정보 토글은 영어로 표기된다는 기존 강의 내용은 이번에 재확인 못 함 | 위 요금제 페이지들 | 2026-12-07 | M |

## 5. 현재 초급 코스 수정 필요

파일은 모두 `C:/Users/User/Documents/coding/프롬핏/content/courses/` 아래. lastVerified가 2026-10-26인 강의(01, 02, 08, 10)는 갱신 대상.

1. **beginner/10-safe-use-next-steps.mdx:71** "Gemini는 최대 72시간" — 공식 문서에서 72시간 근거를 찾지 못함. 수정: "Gemini는 기록을 꺼도 대화가 약 2개월 계정에 남아요(기록 화면에는 안 보여요). 사람이 검토한 대화는 삭제해도 오래 보관될 수 있어요."
2. **10:67** Gemini 끄는 곳 "myactivity.google.com/product/gemini → 활동 기록 보관 → 사용 중지" — 현재 메뉴는 gemini.google.com 하단 "설정 및 도움말" → "기록". 수정: "'설정 및 도움말 → 기록'에서 '텍스트 및 업로드한 파일을 포함한 채팅 콘텐츠' 체크를 해제(이 설정은 기록이 켜져 있어야 보여요). 기록 자체를 끄면 대화가 기록에 남지 않지만 약 2개월 보관돼요." 기본값은 켜짐(18세 이상).
3. **10:65 및 10:29, 10:33(퀴즈 q2)** ChatGPT 항목명 "모델 개선을 위한 데이터 학습 허용" — 공식 영문 라벨은 "Improve the model for everyone". 한국어 UI 라벨을 로그인 화면에서 직접 확인해 다시 적을 것. 경로는 "프로필 메뉴 → 설정 → 데이터 제어"로 유지 가능. 로그인 전에도 같은 설정이 있고 브라우저에 저장된다는 점 추가.
4. **10:66** Claude "왼쪽 아래 내 이름 → 설정 → 개인정보보호 → Help improve our AI models" — 경로는 공식과 일치(Settings → Privacy). "이미 학습이 시작된 데이터와 이미 학습된 모델에는 남는다", "Incognito 채팅은 항상 제외"를 추가.
5. **10:71** "엄지 버튼을 누르면 그 대화는 학습에 쓰일 수 있어요" — 맞음(ChatGPT 확인, Claude는 최대 5년 보관). 유지하되 ChatGPT 임시 채팅(학습 제외, 안전 목적 최대 30일 보관)과 Claude Incognito를 "민감한 대화 대안"으로 한 줄 추가.
6. **beginner/08-files-and-images.mdx:54** ChatGPT "사진 추가 또는 파일 추가(파일 추가는 로그인해야 쓸 수 있어요)" — 현재 영문 항목명은 "Add photos & files"(한 개 메뉴)이고 Free도 업로드 가능하다고 안내됨. 수정: 로그인한 뒤 + → "사진 및 파일 추가(한국어 UI 재확인)". 로그인 전 제한 설명은 삭제하거나 재확인.
7. **08:55** Claude "파일 업로드 또는 추가" → 공식 항목명은 "Add files or photos"(+ 버튼, 한국어 UI 재확인). **08:56** Gemini "파일 업로드" → 하단 "파일 추가" 후 "파일 업로드" 두 단계.
8. **08:58 Figure(attach-menu.webp)와 alt** 로그인 전 ChatGPT + 메뉴 캡처(사진 추가, 웹 검색, 흐린 파일 추가) — 현재 UI와 다를 가능성이 높음. 재촬영 필요.
9. **08:48** "무료로 쓰면 올릴 수 있는 양에 제한" — 구체 수치로 보강: ChatGPT Free 하루 3개, Claude 채팅당 20개·파일당 500MB·PDF 1000쪽(100쪽 이하만 그림 분석), Gemini 프롬프트당 최대 10개·파일 100MB(동영상 2GB). 오디오 업로드는 ChatGPT Free 불가.
10. **beginner/02-first-chat.mdx:47** "많이 쓰면 잠시 기다려야 하거나, 조금 덜 똑똑한 AI가 대신 답해요" — 도구별로 다름. 수정: ChatGPT Free는 일상 텍스트 대화 무제한(이미지·업로드 등은 별도 한도), Claude Free는 5시간 단위·주간 한도, Gemini는 5시간마다 새로고침되는 사용량 한도. "덜 똑똑한 AI" 표현은 ChatGPT 도움말의 "한도 도달 시 다른 모델로 계속될 수 있음"과 맞는 부분만 남길 것.
11. **02:75** "ChatGPT는 오른쪽 위 '무료로 회원가입'" — 현재 화면 문구 미확인(L). 버튼 이름을 박지 말고 "가입 또는 로그인 버튼"으로 쓰거나 재촬영 후 확인. 가입 방법(이메일·구글 등)도 이번에 직접 확인 못 함.
12. **02:41-43 표** 시작 주소(chatgpt.com, claude.ai, gemini.google.com)는 도움말에서 확인된 범위로 맞음. 가입 가능 계정 종류(이메일·구글 등)는 미확인이므로 "계정 종류는 화면 안내를 따라요"로 완화.
13. **beginner/02-first-chat.mdx(전체) 및 courses.json:19** "무료 요금제 차이" 목표 — 본문에 실제 차이 표가 없음. 이번 기준선의 플랜 표(1절)를 바탕으로 "무료에서 되는 것/안 되는 것" 표 추가. 가격은 ChatGPT를 제외하고 Claude Pro $17(연간)/$20(월), Gemini AI Plus ₩7,500만 사용 가능.
14. **beginner/07-refine-in-conversation.mdx:43** 메모리 설명 "켜져 있으면 지난 대화를 조금 참고하기도" — 맞음. 단, Claude는 메모리가 Free에도 있고 과거 채팅 검색은 유료 전용, ChatGPT Free 메모리는 "제한적". 도구별 한 줄 추가 권장.
15. **beginner/01-what-is-ai.mdx:70** "인터넷 검색을 해도 잘못 옮길 때가 있어요" — 유지(ChatGPT Free 웹 검색, Claude Free 웹 검색 모두 확인됨). 환율 예시 숫자는 설명용이므로 "예시 숫자예요" 한 줄 명시 권장.
16. **전 강의 lastVerified 갱신** 01·02·08·10은 2026-10-26 → 위 수정 후 2026-12-07로. 출처 주석 중 `support.claude.com/en/articles/8602283-about-free-claude-usage` (02 하단)는 현재 404 — 교체: https://claude.com/ko/pricing 과 https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context. `help.openai.com/en/articles/9275245-chatgpt-free-tier-faq`, `8555545-file-uploads-faq`, `7730893-data-controls-in-chatgpt`는 현재 유효하나 제목·내용이 바뀜.
17. **content/courses/courses.json:43, :53 (중급)** "GPTs·스킬·프로젝트", "나만의 GPTs" — 개인 ChatGPT 계정에서는 GPT 새로 만들기 불가, Gemini Gems는 2026-11부터 스킬로 전환. 수정: "프로젝트·스킬·지침"(ChatGPT 프로젝트+Claude 프로젝트·스킬+Gemini 스킬)으로 바꾸고 GPTs는 "남이 만든 GPT 쓰기"로만 언급.
18. **courses.json:73-75 (고급)** "API 첫걸음", "MCP 이해하기" — 방향은 유효. API는 토큰 과금(입력·출력 분리, 배치 -50%)을, MCP는 "AI용 USB-C 포트" 공식 비유를 기준으로 쓰되 모델·가격 숫자는 강의에 고정하지 말 것.
19. **모델명 정책** 현재 초급 강의 본문에는 구체 모델명이 없음(양호). 앞으로도 "무료 기본 모델/유료 상위 모델"로 쓰고, 이 문서의 모델명(GPT-6·Fable 5.2·Gemini 4 등)은 변동이 잦아 본문에 고정하지 않는다.

## 확인 못 한 항목 (다음 라운드)
- ChatGPT Go/Plus/Pro 금액, 한국어 UI 라벨 전부(데이터 제어 토글, 파일 추가 메뉴, 가입 버튼).
- Claude 무료 사용량 도움말(8602283)은 404. 무료 한도 수치 자체는 공식적으로 고정 수치가 없음(가격 페이지: "제한적, 5시간·주간").
- ChatGPT Work/dot, Claude Duet·Cowork, Gemini 태스크 모드 같은 에이전트 기능의 정의 문서.
- n8n·Make·Zapier 가격·무료 한도(이번 범위에서 읽지 못함).
- Gemini 무료 플랜의 Deep Research·파일 한도 구체 수치, 인간 검토 3년 보관의 원문 직접 대조.

## 2차 확인 (2026-12-07, design.md §8-3)

로그인 없이 공식 페이지에서 확인한 값만 적었다. 신뢰도 H=공식 페이지 본문 직접 확인, M=요약 도구 경유·일부 간접·원문 일부 미열람, L=미확인. "로그인 필요"는 앱 안 한국어 UI 라벨처럼 공식 도움말만으로는 확정할 수 없는 항목이다. 한국어 도움말(`ko-kr`, `/ko`, `hl=ko`)이 있는 경우 그 문구를 우선 적었으나, 도움말 문구와 앱 화면 라벨은 다를 수 있다.

| 항목 | 확인 값 | 출처 URL | 확인일 | 신뢰도 | 상태 |
|---|---|---|---|---|---|
| ChatGPT 월 가격(한국) | Free ₩0 / Go ₩13,000 / Plus ₩29,000 / Pro는 "₩159,000부터"(Pro 100 ₩159,000, Pro 200 ₩299,000, Pro 500 ₩790,000). 세금 포함 여부는 페이지에 표기 없음. 가격은 자주 바뀌므로 본문에는 확인일과 함께 쓰거나 "유료" 구분만 쓴다 | https://chatgpt.com/ko-KR/pricing/ | 2026-12-07 | H | 확인됨 |
| ChatGPT Free 한도 | 일상 텍스트 대화 무제한(악용 방지 제한). 업로드 포함 메시지·이미지 생성·음성·심층 리서치·메모리는 "제한적". 이미지 생성·데이터 분석·파일 업로드는 도구별 별도 한도, 한도 도달 시 초기화 시각 표시 | https://chatgpt.com/ko-KR/pricing/ , https://help.openai.com/en/articles/9275245-chatgpt-free-tier-faq | 2026-12-07 | H | 확인됨 |
| ChatGPT Free 음성 | 대화형 Voice에 "Free: GPT-Live-1.1 Quip 제한적 이용(24시간 롤링 기준, 한도는 변경될 수 있음)". Go 3시간, Plus 3시간. 웹은 메시지 상자 "Start Voice", 받아쓰기는 "Dictate". 구형 Advanced·Standard 음성은 2026-12-11 종료되고 Live로 자동 전환 | https://help.openai.com/en/articles/20001274-chatgpt-voice | 2026-12-07 | H | 확인됨 |
| Claude Free 음성 | 음성 모드는 Free 포함 전 플랜, 모바일(iOS·Android)·데스크톱·웹. 모바일 입력창의 음성 모드 아이콘(파형)으로 시작. 음성 대화도 일반 사용 한도에 포함. 받아쓰기(dictation)는 별도 기능 | https://support.claude.com/en/articles/11101966-use-voice-mode | 2026-12-07 | H | 확인됨 |
| Gemini Free 음성 | 무료 플랜에 Gemini Live 포함(구독 페이지 플랜 표). 1차 확인 값 재인용, 이번에 Live 도움말 본문은 열지 않음 | https://gemini.google/kr/subscriptions/?hl=ko | 2026-12-07 | M | 확인됨 |
| 사진·파일로 질문: ChatGPT Free | Free도 이미지·파일 업로드 가능(별도 한도). 가격표에는 "업로드를 포함한 메시지 제한적 이용". 1차 값: Free 하루 3개, 이미지 20MB | https://help.openai.com/en/articles/9275245-chatgpt-free-tier-faq , https://help.openai.com/en/articles/8555545-uploading-files-and-audio-to-chatgpt | 2026-12-07 | H | 확인됨 |
| 사진으로 질문: Claude | "+ → Add files or photos", iOS는 "Camera/Photos/Files". 이미지 JPEG·PNG·GIF·WebP, 채팅당 20개. 도움말에 플랜 제한 문구 없음(Free 명시도 없음) | https://support.claude.com/en/articles/8241126-upload-files-to-claude | 2026-12-07 | M | 확인됨 |
| 사진으로 질문: Gemini | 하단 "파일 추가 → 파일 업로드", 프롬프트당 최대 10개, 한도 확대는 Google AI 요금제. 이미지 질문이 무료에서 되는지 도움말에 명시 문구는 없고 구독 페이지 무료 목록(이미지 생성 등)과 한도 설명으로 추정 | https://support.google.com/gemini/answer/14903178?hl=ko | 2026-12-07 | M | 확인됨 |
| ChatGPT 임시 채팅 | 한국어 도움말 표기 "임시 채팅"(영문 Temporary chat). 기록·메모리에 남지 않고 모델 개선에 쓰이지 않음, 안전 목적 최대 30일 보관 가능, 시작 전 "개인화" 여부 선택, 저장하면 일반 채팅으로 전환 | https://help.openai.com/ko-kr/articles/7730893-data-controls-in-chatgpt , https://help.openai.com/en/articles/8914046-temporary-chat-in-chatgpt | 2026-12-07 | H | 확인됨 |
| Claude 시크릿 채팅 | 한국어 도움말 표기 "시크릿 채팅"(영문 Incognito chat). Free 포함 전 플랜. 프로젝트 밖 새 채팅 오른쪽 위 유령 아이콘. 기록·메모리에 저장되지 않고 학습에 쓰이지 않음. **단 기본 30일간 보관됨**(1차 강의 문구 "저장 안 됨"에 이 보관 기간 추가 필요). 새 Claude 환경에서는 시크릿 채팅에서 파일 생성·코드 실행 불가. 시크릿 채팅으로 전환·저장 불가 | https://support.claude.com/ko/articles/12260368-use-incognito-chats , https://support.claude.com/en/articles/12260368-use-incognito-chats | 2026-12-07 | H | 확인됨 |
| Gemini 임시 채팅 | 한국어 도움말 표기 "임시 채팅"(컴퓨터: gemini.google.com에서 "새 채팅" 옆). 개인 Google 계정 필요. 학습에 쓰이지 않고 **임시 채팅·기록 끈 채팅은 계정에 약 2개월 보관**(최근 24시간 채팅을 문맥으로 사용). 한국어 개인정보 허브 기준이며, 일부 검색 요약은 "72시간"이라 했으나 한국어 허브 본문에는 없음 | https://support.google.com/gemini/answer/13594961?hl=ko , https://support.google.com/gemini/answer/13275745?hl=ko | 2026-12-07 | H | 확인됨 |
| ChatGPT 학습 끄기 위치 | 한국어 도움말: 프로필 메뉴 → 설정 → 데이터 제어 → "모두를 위한 모델 개선" 끄기(모바일: 사이드바 → 프로필 아이콘 → 설정 → 데이터 제어). 로그인 전에도 설정 가능, 브라우저에 저장. 끄면 채팅 기록은 유지. 좋아요·싫어요 피드백 시 그 대화 전체가 학습에 쓰일 수 있음. 보이스 모드는 별도 설정 | https://help.openai.com/ko-kr/articles/7730893-data-controls-in-chatgpt | 2026-12-07 | H | 확인됨 |
| Claude 학습 끄기 위치 | 한국어 개인정보 센터: 이름 → 설정 → 개인정보 보호 → "AI 모델 개선 지원" 버튼으로 켜기/끄기. 끄면 새 채팅부터 제외(이미 학습된 모델에는 남음), 안전 분류기에 걸린 대화는 예외. 시크릿 채팅은 항상 제외. 피드백(엄지)은 전체 대화를 최대 5년 보관 | https://privacy.claude.com/ko/articles/12109829-how-do-i-change-my-model-improvement-privacy-settings , https://privacy.claude.com/en/articles/10023580-is-my-data-used-for-model-training | 2026-12-07 | H | 확인됨 |
| Gemini 학습 끄기·보관 | 1차 값(설정 및 도움말 → 기록, "텍스트 및 업로드한 파일을 포함한 채팅 콘텐츠") 유지. 이번에 한국어 허브 원문 확인: 자동 삭제 기본 18개월(3개월·36개월·무기한 선택), 기록을 삭제해도 인적 검토 채팅은 최대 3년 보관, 임시 채팅·기록 끈 채팅은 약 2개월 | https://support.google.com/gemini/answer/13594961?hl=ko | 2026-12-07 | H | 확인됨 |
| ChatGPT 웹 검색 | Free·Go·Plus·Pro 포함, 로그인 안 한 사용자도 가능. 질문에 따라 자동 검색. 직접 켜기: 웹에서 메시지 상자 "+" → "Web search"(또는 `@` → Web search). 플랜 한도 적용 | https://help.openai.com/en/articles/9237897-searching-the-web-with-chatgpt | 2026-12-07 | H | 확인됨 |
| Claude·Gemini 웹 검색 켜는 위치 | Claude Free에 웹 검색 포함(1차, 가격 페이지)은 확인됐으나 켜는 메뉴 이름·위치는 이번에 공식 문서에서 못 찾음. Gemini 일반 채팅의 검색 on/off는 공식 문서 미확인(Deep Research는 Google 검색이 기본 소스) | https://claude.com/ko/pricing , https://support.google.com/gemini/answer/15719111?hl=ko | 2026-12-07 | L | 로그인 필요 |
| 앱 안 한국어 UI 라벨 | 도움말 문구와 실제 화면 라벨이 같은지는 로그인 후에만 확정 가능. 오너 확인 목록: (1) ChatGPT "설정 → 데이터 제어 → 모두를 위한 모델 개선" 실제 라벨, (2) ChatGPT 입력창 "+" 메뉴의 파일 추가·웹 검색·생각하기 한국어 이름, (3) ChatGPT·Claude·Gemini 가입/로그인 버튼 문구(가입 방법 이메일·구글 등), (4) Claude 설정 → 개인정보 보호의 토글 문구가 한국어("AI 모델 개선 지원")인지 영어("Help improve our AI models")인지, (5) Claude "+" 메뉴의 파일·웹 검색 항목명, (6) Gemini 하단 "설정 및 도움말 → 기록" 이름, (7) 세 도구 음성 입력 아이콘 모양·위치, (8) 한국에서 ChatGPT Free에 광고가 보이는지 | 해당 앱(로그인 후 직접 확인) | 2026-12-07 | L | 로그인 필요 |
| Claude 커넥터(Free) | 웹 커넥터는 Claude·Cowork·데스크톱·모바일의 **모든 사용자**에게 제공(Free 포함). 경로: 채팅 "+" → Connectors → Manage connectors, 또는 Customize → Connectors의 "+" | https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities | 2026-12-07 | H | 확인됨 |
| 원격 MCP: Claude | 커스텀 커넥터(원격 MCP)는 Free·Pro·Max·Ultra·Team·Enterprise 전 플랜. **Free는 커스텀 커넥터 1개 제한**. 서버는 공개 인터넷에서 HTTPS 443으로 접근 가능해야 함(Anthropic 클라우드에서 접속), 비검증 서비스 연결 보안 주의 | https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp | 2026-12-07 | H | 확인됨 |
| 원격 MCP: ChatGPT·Gemini | ChatGPT 가격표에 "개발자 모드(베타)"·"플러그인" 행이 있으나 플랜별 표시를 텍스트로 추출하지 못했고 MCP 연결 전용 도움말은 이번에 열지 않음. Gemini는 해당 문서 미확인. 초급·중급에서는 Claude만 다루거나 "도구별 상이"로 쓴다 | https://chatgpt.com/ko-KR/pricing/ | 2026-12-07 | L | 공식 자료 없음 |
| OpenAI API 선불 충전 | 최소 구매 $5(기본 제안 $10), 자동 충전(auto-reload)이 설정 중 기본 켜짐, 자동 충전 최소 $5. 구매 크레딧은 1년 뒤 소멸, 환불 불가(법령 요구 시 제외) | https://help.openai.com/en/articles/8264644-setting-up-and-managing-prepaid-api-billing | 2026-12-07 | H | 확인됨 |
| Anthropic API 선불 충전 | Claude API는 무료 티어·무료 체험·가입 크레딧 없음. 크레딧 최소 구매 $5. 크레딧 1년 뒤 소멸, 환불 불가. Max·Ultra·Team은 월 API 크레딧 포함(Claude 앱·Claude Code에는 사용 불가) | https://platform.claude.com/docs/en/about-claude/pricing , https://support.claude.com/en/articles/8977456-how-do-i-pay-for-my-claude-api-usage | 2026-12-07 | H | 확인됨 |
| Google AI Studio(Gemini API) | 새 계정은 무료 티어(일부 모델만)로 시작. 유료 전환은 결제 계정 연결 + 크레딧 선불, 최소 구매 $5. 가격 페이지에서 일부 Flash 계열은 무료 티어에 "Free of charge"이고, 무료 티어는 "Used to improve our products: Yes". 문서 주소가 ai.google.dev에서 aistudio.google.com/docs로 이전됨 | https://aistudio.google.com/docs/billing , https://aistudio.google.com/docs/pricing | 2026-12-07 | H | 확인됨 |
| n8n | **클라우드 무료 플랜 없음.** Starter 월 €20(연 결제 기준) 실행 2,500회, Pro €50 10,000회, 모두 "무료 체험(카드 불필요)" 시작. 무료는 GitHub의 자체 설치 Community Edition. 무료 체험 기간 일수는 이번에 못 읽음 | https://n8n.io/pricing/ | 2026-12-07 | H | 확인됨 |
| Make | 무료 플랜 존재, 월 1,000 크레딧(가격 페이지 FAQ 문구). 플랜 카드 자체는 스크립트 렌더링으로 못 읽었고 활성 시나리오 수 등 다른 한도는 미확인. 크레딧이 소진되면 시나리오 중단 | https://www.make.com/en/pricing | 2026-12-07 | M | 확인됨 |
| Zapier | Free forever $0, 월 100 tasks, 2단계 Zap·Zapier MCP·SDK(베타) 포함. Professional $19.99부터(월 750 tasks, 다단계 Zap), Team $69부터(월 2,000 tasks). "Zapier MCP 사용 2027-01-05까지 무료" 한시 안내 | https://zapier.com/pricing | 2026-12-07 | H | 확인됨 |
| Apps Script 한도 | 일반 계정(gmail.com) vs Workspace: 트리거 일일 총 실행시간 90분 vs 6시간, 1회 실행 6분(동일), 일일 이메일 수신자 100 vs 1,500, URL Fetch 일 20,000 vs 100,000, 스크립트당 사용자 트리거 20개. 요약 도구 경유 표라 값 재열람 권장 | https://developers.google.com/apps-script/guides/services/quotas | 2026-12-07 | M | 확인됨 |
| ChatGPT 프로젝트 지침·파일 | 프로젝트 = 채팅·파일·지침 묶음. 지침은 프로젝트 설정(…→ 프로젝트 설정 → 지침)에 입력, 해당 프로젝트 안에서만 적용되고 전체 맞춤 지침보다 우선. 기존 채팅을 옮기면 프로젝트의 지침·파일 컨텍스트가 그대로 적용됨. Free는 프로젝트 공유 시 파일 5개·협업자 5명(Go·Plus 25개/10명, Pro 40개/100명). 가격표 1차 값은 프로젝트를 Plus 이상으로 표기하나 도움말은 Free 한도를 명시 → 불일치, 플랜별 제공은 로그인 확인 | https://help.openai.com/ko-kr/articles/10169521-projects-in-chatgpt | 2026-12-07 | M | 확인됨 |
| Claude 프로젝트 | 프로젝트 지식에 올린 것은 프로젝트 안 **모든 채팅**에서 쓰이고, 프로젝트 지침도 프로젝트 안 모든 채팅에 적용. Free는 최대 5개. 단 **프로젝트 지식에 추가하지 않은 정보는 프로젝트 안 채팅끼리 공유되지 않음**. 새 버전 프로젝트(베타, Team·Enterprise)는 다를 수 있음 | https://support.claude.com/en/articles/9519177-how-can-i-create-and-manage-projects | 2026-12-07 | H | 확인됨 |
| Gemini 프로젝트류(Gems·Notebooks) | Gem → 스킬 전환(1차)은 유지. 프로젝트 지침·파일이 모든 대화에 적용되는 Gemini 기능의 공식 설명은 이번에 찾지 못함. 개인정보 허브 목차에 "Notebooks"가 있으나 본문 미열람 | https://support.google.com/gemini/answer/13594961?hl=ko | 2026-12-07 | L | 공식 자료 없음 |
| 프로젝트 안 대화끼리 맥락 공유 | Claude: 공유되지 않음(위 문구, H). ChatGPT: 도움말이 "프로젝트의 메모리"를 별도 문서로 안내, 공유 프로젝트는 프로젝트 전용 메모리 사용(M, 해당 문서 미열람). Gemini: 미확인. 중급 9강은 도구별로 "있다/없다"를 단정하지 말 것 | https://support.claude.com/en/articles/9519177-how-can-i-create-and-manage-projects , https://help.openai.com/ko-kr/articles/10169521-projects-in-chatgpt | 2026-12-07 | M | 확인됨 |
| Gemini 무료 Deep Research | 구독 페이지(1차)는 무료 플랜에 Deep Research 포함으로 표기. 한국어 도움말은 18세 이상·로그인 필요, 기본 소스 Google 검색, 계획서 검토 후 시작, 보고서 보통 5~10분, 기록이 켜져 있어야 이전 보고서 열람. 일일 한도 수치는 도움말의 동적 탭이라 텍스트로 못 읽음(남은 횟수는 앱이 안내) | https://support.google.com/gemini/answer/15719111?hl=ko , https://gemini.google/kr/subscriptions/?hl=ko | 2026-12-07 | M | 확인됨 |
| Gemini 무료 Deep Research 일일 한도 수치 | 공식 도움말에서 수치 추출 불가. 커뮤니티 글의 숫자는 공식이 아니므로 쓰지 않는다. 오너가 무료 계정에서 Deep Research 시작 화면의 안내 문구를 확인 | https://support.google.com/gemini/answer/15719111?hl=ko | 2026-12-07 | L | 로그인 필요 |
| Gemini 무료 한도·컨텍스트 | 사용량 한도는 5시간마다 갱신, 주간 한도 있음, 한도는 변경될 수 있음. 미가입(무료) 컨텍스트 윈도우 32,000토큰(Plus 128,000, Pro·Ultra 100만). 무료 대비 Plus 2배, Pro 4배. 사고 모델·Pro에 사용량 한도, 한도 도달 시 빠른 모델로 계속 | https://support.google.com/gemini/answer/16275805?hl=ko | 2026-12-07 | H | 확인됨 |
| Gemini 인적 검토 3년 보관 | 한국어 허브 원문: "기록을 삭제해도 인적 검토자가 검토한 채팅(및 언어·기기 유형·위치 정보·의견 등 관련 데이터)은 삭제되지 않고 최대 3년 보관". 1차 M에서 H로 상향 | https://support.google.com/gemini/answer/13594961?hl=ko | 2026-12-07 | H | 확인됨 |
| OpenAI Evals 종료 | 공식 문서: "The OpenAI Evals API and dashboard shut down on November 30, 2026"(오늘 기준 이미 종료). 대체로 Promptfoo 안내. 오픈소스 `openai/evals` 저장소 상태는 이번에 미확인. → 모든 강의에서 OpenAI Evals를 쓰지 않거나 "종료됨"으로만 적는다 | https://developers.openai.com/api/docs/guides/evals | 2026-12-07 | H | 확인됨 |
| ChatGPT 생각하기·사고 수준 | Free·Go: 한국어 도움말 "생각하기"(웹 입력창 Think, 모바일 + 메뉴 Think harder), GPT-5.6 Luna 기반. 유료: 사고 수준 Instant·Medium·High·Extra High·Pro. Plus는 Medium·High만, Extra High·Pro 수준은 Pro 이상. 사고 사용량 한도 도달 시 다른 모델로 계속 응답, Pro 모델은 한도 있음. 정확도·비용 이득은 도움말에 없음 | https://help.openai.com/ko-kr/articles/20001354-gpt-6-and-other-models-in-chatgpt | 2026-12-07 | H | 확인됨 |
| Claude 생각 옵션 | 모델 메뉴(전송 버튼 옆)에서 모델명 → Effort 위에 올림 → "Thinking"(또는 "Extended") 토글, 모델마다 표기 다름. 도움말은 필요 없을 때 끄면 컨텍스트·사용량을 아낀다고 안내, 무료 한도와의 직접 수치는 없음. 검색 요약 경유(문서 본문 미열람) | https://support.claude.com/en/articles/8664678-change-the-model-effort-and-thinking-settings | 2026-12-07 | M | 확인됨 |
| Gemini 생각 옵션 | 모델 선택기(하단 모델 이름)에 "빠른 모델·사고 모델·Pro". 사고·Pro에 사용량 한도, 자동 모델 선택이 꺼지면 Flash-Lite 사용. 검색 요약 경유, 로그인해야 모델 전환 가능 | https://support.google.com/gemini/answer/18648722?hl=ko | 2026-12-07 | M | 확인됨 |
| 깊이 생각의 정확도·비용 공식 근거, 추론 모델 프롬프트 권장 | 공식 제품 도움말에서 정확도 향상 수치는 찾지 못함. 추론 모델용 프롬프트 권장은 이번 라운드에서 조사하지 않음 | — | 2026-12-07 | L | 공식 자료 없음 |
| 한국저작권위원회 AI 안내서 존재 | 위원회 누리집에 「생성형 AI 저작권 안내서」(2023.12 발행, 108면, 공공누리 제4유형: 출처표시·상업적 이용 금지·변경 금지), 「생성형 인공지능 결과물에 의한 저작권 분쟁 예방 안내서」, 「생성형 인공지능 활용 저작물의 저작권 등록 안내서」(2025-06-30 등록) 게시. **공공누리 제4유형이므로 본문 인용·전재 금지, 링크와 요약만** | https://www.copyright.or.kr/gov/nuri/view.do?brdctsno=52591 , https://www.copyright.or.kr/gov/nuri/view.do?brdctsno=54252 | 2026-12-07 | H | 확인됨 |
| AI 산출물 보호 여부(안내서 요지) | 등록 안내서 요지(공식 도메인 검색 요약): 사람의 창작적 기여가 인정되지 않는 AI 산출물은 저작물로 등록할 수 없고, 기여가 있는 부분(수정·추가·삭제, 선택·배열·구성의 창작성)만 효력이 미침. 단순 프롬프트 몇 번 입력은 불충분하다는 입장. 신청 시 AI 생성 부분을 제외 표시. PDF 원문은 열지 못함 → 단정 전 원문 확인 필요 | https://www.copyright.or.kr/gov/nuri/view.do?brdctsno=54253 | 2026-12-07 | M | 확인됨 |
| AI기본법 시행령(표시 세부) | 「인공지능 발전과 신뢰 기반 조성 등에 관한 기본법 시행령」(대통령령, 공포 2026-08-18, 시행 2026-08-20) **제23조**. 법 제31조 이행 방법: ① 고영향·생성형 AI 제품·서비스는 AI 기반 운용 사실을 이용자에게 사전 고지(제품·계약서·약관 기재, 화면 표시, 장소 게시 등), ② 생성 결과물 표시는 사람이 인식하는 방법 또는 기계 판독 방법(이 경우 생성형 AI 생성 사실을 1회 이상 문구·음성으로 안내), ③ 이용자 나이 등을 고려해 명확히 인식하게, ④ AI 사용이 명백하거나 내부 업무용이면 일부 적용 제외. **의무 주체는 인공지능사업자**(일반 이용자 개인이 아님) | law.go.kr (국가법령정보센터, MST 288781) | 2026-12-07 | H | 확인됨 |
| 수상한 문자·스미싱 공식 안내 | KISA 보호나라 「스미싱 대응 요령」(2024-09-09): 의심 문자는 ① 카카오톡 "보호나라" 스미싱확인서비스(10분 내 정상·주의·악성 답변), ② 문자창 "스팸으로 신고", ③ 보이스피싱지킴이 통합 신고, ④ 알 수 없는 출처 앱 설치 차단. 앱 감염 의심 시 비행기 모드 → 앱 삭제·초기화. 피해 시 국번 없이 112, 금전 피해 시 금융회사에 지급정지 요청. 경찰청 피싱안심SOS: 보이스피싱 피해 즉시 112, 보이스피싱·스미싱 통합 신고·상담 1394, 수법 분류에 기관사칭형·대출사기형·자녀사칭형·납치빙자형. 금융감독원 예방요령: 금융거래정보 요구에 응하지 않기, 현금지급기로 유인하면 보이스피싱, 발신번호는 조작 가능, 피해 시 지급정지 요청(1332) | https://www.boho.or.kr/kr/bbs/view.do?bbsId=B0000127&nttId=71544&menuNo=205021 , https://www.counterscam112.go.kr/campaign/index.html , https://www.counterscam112.go.kr/report/reportGuide.do?type=itg , https://fss.or.kr/fss/main/contents.do?menuNo=200364 | 2026-12-07 | H | 확인됨 |
| 자녀 사칭 메시지 대처 | 공식 분류는 "자녀사칭형"(경찰청). 확인 방법으로 "자녀의 실제 번호로 전화해 확인", 금감원의 "자녀납치 보이스피싱에 미리 대비(친구·선생님 연락처 확보)"는 공식 도메인 검색 요약 기준이며 해당 문장 원문을 이번에 직접 열람하지 못함. 118 상담(KISA)도 검색 요약 기준 | https://www.counterscam112.go.kr/campaign/index.html , https://fss.or.kr/fss/main/contents.do?menuNo=200364 | 2026-12-07 | M | 확인됨 |
| AI에 번호·이름을 가려 붙여넣기 | 공공기관 안내에 이 행동을 권하는 문서는 찾지 못함. 프롬핏 자체 안전 권고로 표기하고 공식 출처처럼 쓰지 않는다 | — | 2026-12-07 | L | 공식 자료 없음 |
| 109 자살예방 상담전화 | 보건복지부 보도자료(2024-01-02): 2024-01-01부터 자살예방 상담번호 "109"로 통합 운영(기존 1393 등 통합), 119처럼 긴급 번호 인식, 필요 시 112 긴급 출동·정신건강복지센터 연계. 24시간·365일 운영은 복지부 FAQ 검색 요약 기준(M). 정신건강상담 1577-0199, 청소년전화 1388은 별도 유지 | https://www.mohw.go.kr/board.es?mid=a10503010100&bid=0027&act=view&list_no=1479607&tag=&nPage=1 , https://www.129.go.kr/109 | 2026-12-07 | H | 확인됨 |
| 112 신고번호 | 경찰청 피싱안심SOS가 보이스피싱 피해 신고를 "112"로 안내. 112 일반 안내 페이지는 이번에 열지 않음 | https://www.counterscam112.go.kr/campaign/index.html | 2026-12-07 | M | 확인됨 |
| 119 안내 문구 | 소방청 공식 안내 페이지를 이번에 열지 않음(복지부 보도자료에 "119와 같이 긴급 상황"이라는 비유만 있음). 강의에는 "119 = 화재·구급" 같은 일반 지식을 쓰되 공식 문구 인용은 보류 | — | 2026-12-07 | L | 공식 자료 없음 |
| 광고 표기 | ChatGPT Free FAQ: "Ads may appear in the Free tier in certain countries", 가격 페이지: Go는 "이 플랜에는 광고가 포함될 수 있습니다". **한국에서 실제로 광고가 노출되는지**는 광고 도움말을 열지 않아 미확인 → 강의에는 "광고가 나올 수 있어요(나라·플랜에 따라)"로만 쓴다 | https://help.openai.com/en/articles/9275245-chatgpt-free-tier-faq , https://chatgpt.com/ko-KR/pricing/ | 2026-12-07 | H | 확인됨 |

### 2차 확인 메모
- 이번 라운드에서 일부 값은 WebSearch 요약이나 WebFetch 요약 도구를 거쳤다(M 표시). 강의 본문에 숫자·고유 문구를 박기 전에 해당 URL 원문을 한 번 더 읽을 것.
- 1차 항목 보정: ① Claude 시크릿 채팅은 "저장되지 않음"이지만 기본 30일 보관된다. ② ChatGPT 가격은 이제 금액 확인됨(1차 L → H). ③ Gemini 인적 검토 3년은 원문 확인(M → H). ④ 한국어 도움말 기준 라벨은 위 표를 참고하되 앱 화면 라벨은 로그인 확인 전까지 "설정 → 데이터 관련 메뉴"처럼 일반 표현을 유지한다.
- 이번 범위에서 다루지 않은 것: Cowork·Claude Code·ChatGPT Work·Gemini 태스크 모드 정의 문서, 에이전트 만들기 기준 도구, 구글 OAuth 리다이렉트, 추론 모델 프롬프트 권장 방식.

// 2026-W49(11/28~12/04) 새 수집·선정 규칙(설계안 v2)으로 처음부터 다시 만든 주차.
// 선정 기록: scripts/news-pipeline/out/v2/2026-W49.selection.md (git 무시 폴더). 에디터 검수 전 초안 — 발행 전 원문 대조 필요.
// 이미지는 모두 원문에서 가져온 것이고 직접 그린 그림·텍스트 카드는 없다. 각 이미지에 출처(credit·creditUrl)를 표기했고, 사용자가 2026-12-09에 출처 표기로 충분하다고 확인했다. 원문에 쓸 만한 이미지가 없던 Anthropic 에세이·코그니션 소식은 새 규칙(이미지 필수)에 따라 뺐다.
import { newsWeekSchema, type NewsWeek } from "../schema";
import { deepFreeze } from "./freeze";

const DESCRIPTION = "구글이 실시간 음성·통역 모델 Gemini 4 Live를 내놓았고, 알리바바는 100만 토큰 문맥을 가진 오픈 모델 Qwen 4를 공개했어요. 국내에서는 전 국민 무료 AI 서비스 '모두의 AI'가 12월 15일 출시로 확정됐어요.";

const baseWeek = {
  slug: "2026-12-1w",
  label: "2026년 12월 1주차",
  shortLabel: "12월 1주차",
  publishedAt: "2026-12-07",
  period: { start: "2026-11-28", end: "2026-12-04" },
  title: "0.39초 만에 답하는 구글 음성 AI, 오픈 모델 Qwen 4, 15일 나오는 '모두의 AI'",
  featuredItemId: 1,
  headlineItemIds: [1,2,3],
  items: [
    {
      "id": 1,
      "media": {
        "type": "image",
        "src": "/images/news/2026-12-1w/item-1-8aaee58d.png",
        "alt": "Gemini 4 Live Translate와 이전 세대·경쟁 모델의 번역 품질, 목소리 품질, 지연 시간을 비교한 표",
        "width": 1600,
        "height": 900,
        "credit": "Google AI Blog",
        "creditUrl": "https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-live-gemini-4-live-translate/"
      },
      "readTime": "2분 컷",
      "source": "Google AI Blog",
      "sourceUrl": "https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-live-gemini-4-live-translate/",
      "title": "구글, 0.39초 만에 대답하는 음성 AI 'Gemini 4 Live' 공개",
      "subtitle": "실시간 통역 모델 Gemini 4 Live Translate도 함께 나와 70개 넘는 언어를 더 빨리 옮겨 줘요.",
      "bullets": [
        "첫 음성이 나오기까지 0.39초로, 1초가 넘던 이전 세대보다 3배 넘게 빨라졌어요.",
        "실시간 통역은 70개 넘는 언어를 지원하고, 시작 대기 시간이 3초 이상에서 2초 미만으로 줄었어요.",
        "통역은 구글 번역 앱(안드로이드·iOS)에서 전 세계에 제공되고, 제미나이 앱에는 한국 억양 음성이 추가됐어요."
      ],
      "body": [
        "구글이 12월 2일 음성 대화 모델 Gemini 4 Live와 실시간 통역 모델 Gemini 4 Live Translate를 공개했어요. 이전과 달라진 점은 속도와 정확도예요. 말을 걸고 첫 음성이 나오기까지 걸리는 시간이 0.39초로, 이전 모델인 Gemini 3.8 Live보다 3배 넘게 줄었고, 음성으로 일을 처리하는 능력을 재는 Tau Voice v2 점수는 65.1%에서 79.6%로 올랐다고 구글은 밝혔어요. 통역 모델은 70개 넘는 언어를 다루고, 통역이 시작되기까지 기다리는 시간이 3초 이상에서 2초 미만으로 줄었어요.",
        "Gemini 4 Live는 제미나이 앱의 Gemini Live와 Search Live(앞으로 몇 주에 걸쳐 전 세계 적용)에 들어가고, 통역은 구글 번역 앱에서 어떤 이어폰으로든 쓸 수 있어요. 제미나이 앱에는 한국을 포함한 여섯 지역의 현지 억양 음성이 새로 생겼고, 12월 10일 출시되는 제미나이 내장 안경의 통역 기능은 미국과 한국에서 먼저 시작해요. 다만 일반 사용자용 요금이나 무료 여부는 글에 나와 있지 않고, 구글 미트 음성 번역은 자격이 되는 구독자에게만 열려요. 수치는 구글이 공개한 비교 차트 기준이며 경쟁 모델 점수는 각 회사 발표값을 옮긴 것이라는 점도 감안해 주세요."
      ],
      "category": "new-tech",
      "isNewTech": true,
      "company": "Google",
      "selectionReason": "[신기술·혁신] 지연 0.39초·통역 70개 언어를 수치로 제시. 번역 앱에서 바로 써 볼 수 있고 한국 우선 출시 포함"
    },
    {
      "id": 2,
      "media": {
        "type": "image",
        "src": "/images/news/2026-12-1w/item-2-c047d52e.png",
        "alt": "Qwen4-35B-A3B와 비교 모델의 코딩·에이전트 벤치마크 8종 막대 그래프",
        "width": 1600,
        "height": 780,
        "credit": "Hugging Face Blog",
        "creditUrl": "https://huggingface.co/blog/qwen4"
      },
      "readTime": "2분 컷",
      "source": "Hugging Face Blog",
      "sourceUrl": "https://huggingface.co/blog/qwen4",
      "title": "알리바바 Qwen 4 공개, 100만 토큰 문맥을 가진 오픈 모델",
      "subtitle": "글·이미지·영상을 함께 읽는 Qwen4-35B-A3B가 상업 이용이 가능한 Apache-2.0 라이선스로 풀렸어요.",
      "bullets": [
        "누구나 내려받아 쓸 수 있는 오픈 가중치 모델이고 라이선스는 Apache-2.0이에요.",
        "글·이미지·영상을 입력으로 받고, 한 번에 100만 토큰 분량의 문맥을 다뤄요.",
        "llama.cpp, MLX용 압축판이 함께 나와 개인 컴퓨터에서 돌려 볼 길이 열렸어요."
      ],
      "body": [
        "알리바바 Qwen 팀이 새 모델 Qwen4-35B-A3B를 공개했고, 허깅페이스가 12월 4일 사용법을 정리한 글을 올렸어요. 이전과 달라진 점은 구조예요. 미리보기 모델(Qwen3.8-Flash-Next)에서 선보였던 새 설계를 정식 모델에 적용해, 약 35B 규모의 본체 가운데 토큰마다 약 3.8B만 골라 쓰는 방식으로 움직여요. 글과 이미지, 영상을 함께 이해하고 100만 토큰 문맥을 기본으로 지원해요. 허깅페이스는 이 모델이 훨씬 큰 Qwen 3.8 Flash Next와 비슷하거나 일부 과제에서는 더 낫다고 소개했는데, 비교 결과는 차트로만 제시됐어요.",
        "회사 문서를 외부 서버에 보내기 어려운 팀이나, 구독료 없이 자기 장비에서 AI를 돌려 보려는 사람에게 선택지가 하나 늘었어요. 글에는 애플 실리콘 M5에서 압축판을 돌릴 때 새 초안 예측 기능으로 생성 속도가 22% 빨라졌다는 내용도 있어요. 다만 아직 주의할 점이 있어요. 제목은 '온디바이스'지만 어느 정도 메모리가 필요한지 기준은 글에 없고, 서버 예시는 고가 GPU(H200) 한 장을 기준으로 해요. 설치와 실행은 개발 도구에 익숙해야 하고, 출력은 글만 나와요."
      ],
      "category": "new-tech",
      "isNewTech": true,
      "company": "Alibaba",
      "selectionReason": "[신기술·혁신] 상업 이용 가능한 오픈 모델에 100만 토큰 문맥·영상 입력. 로컬 실행 선택지가 넓어짐"
    },
    {
      "id": 3,
      "media": {
        "type": "image",
        "src": "/images/news/2026-12-1w/item-3-96d09d0f.jpg",
        "alt": "과학기술정보통신부 장관이 AI 정책 회의에서 발언하는 모습",
        "width": 745,
        "height": 496,
        "credit": "아시아경제",
        "creditUrl": "https://view.asiae.co.kr/article/2026120209433814168"
      },
      "readTime": "2분 컷",
      "source": "아시아경제",
      "sourceUrl": "https://view.asiae.co.kr/article/2026120209433814168",
      "title": "전 국민 무료 AI '모두의 AI', 12월 15일 출시 확정",
      "subtitle": "SK텔레콤·카카오·KT 세 컨소시엄이 국산 AI 모델로 만든 서비스가 하나의 이름 아래 나와요.",
      "bullets": [
        "공동 브랜드는 '모두의 AI', 서비스는 에이닷올(SK텔레콤)·톡톡박사(카카오)·이음큐브(KT) 세 가지예요.",
        "전화·문자, 카카오톡, TV처럼 이미 쓰는 창구에서 AI에게 묻고 신청할 수 있게 한다는 계획이에요.",
        "공공서비스는 올해 31개, 내년 15개를 차례로 연결해요."
      ],
      "body": [
        "과학기술정보통신부가 추진해 온 전 국민 무료 AI 서비스의 이름이 '모두의 AI'로 정해졌고, 출시일은 12월 15일로 확정됐어요. 세 컨소시엄이 각자 국산 AI 모델로 서비스를 만들어요. SK텔레콤의 '에이닷올'은 전화와 문자로, 카카오의 '톡톡박사'는 카카오톡 안에서 캐릭터 '복심이'와 대화하며, KT의 '이음큐브'는 TV 등에서 부동산·쇼핑 같은 생활 정보를 다뤄요. 올해 연결되는 공공서비스 31개에는 AI 맞춤형 건강관리와 AI 국세 상담 등이 들어 있어요.",
        "출시 초기에는 질문에 답하는 챗봇 기능이 중심이고, 일을 대신 처리하는 에이전트 기능은 내년부터 단계적으로 넓어져요. 배경훈 부총리 겸 과기정통부 장관은 국무회의에서 '모두의 AI'가 해외 유료 AI 버전의 90% 이상 성능에 도달했다고 말했는데, 이는 정부 측 설명이고 근거 자료는 기사에 제시되지 않았어요. 하루 이용 한도 같은 세부 조건도 아직 공개되지 않았으니 15일 출시 내용을 확인해 보세요."
      ],
      "category": "product",
      "isNewTech": false,
      "company": "과학기술정보통신부",
      "selectionReason": "[제품·한국] 누구나 무료로 쓰는 국내 서비스의 이름과 출시일 확정. 독자가 15일부터 직접 써 볼 수 있음"
    },
    {
      "id": 4,
      "media": {
        "type": "image",
        "src": "/images/news/2026-12-1w/item-4-adf3eee7.png",
        "alt": "Chronos-3에 LLM을 붙였을 때의 예측 정확도와 걸리는 시간을 비교한 그래프",
        "width": 1200,
        "height": 1040,
        "credit": "Amazon Science",
        "creditUrl": "https://www.amazon.science/blog/introducing-chronos-3-steering-forecasts-with-natural-language"
      },
      "readTime": "2분 컷",
      "source": "Amazon Science",
      "sourceUrl": "https://www.amazon.science/blog/introducing-chronos-3-steering-forecasts-with-natural-language",
      "title": "아마존 Chronos-3, 글로 사정을 알려 주면 예측이 달라져요",
      "subtitle": "공휴일이나 신규 매장 개점 같은 맥락을 문장으로 덧붙일 수 있는 수요 예측 모델이 오픈 가중치로 공개됐어요.",
      "bullets": [
        "숫자 기록만 보던 예측 모델에 '무슨 일이 있는지'를 글로 알려 줄 수 있게 됐어요.",
        "아마존이 만든 평가(fev-text)에서 글 맥락을 주면 예측 오차가 평균 약 30% 줄었다고 해요.",
        "Apache 2.0 라이선스로 다섯 가지 크기가 공개됐어요."
      ],
      "body": [
        "아마존이 시계열 예측 모델의 새 버전 Chronos-3를 공개했어요. 매출이나 전력 사용량처럼 시간에 따라 쌓이는 숫자를 보고 앞날을 내다보는 모델이에요. 이전과 달라진 점은 글로 예측을 조정할 수 있다는 거예요. 이전 버전인 Chronos-2는 숫자 자료만 받았지만, 이번에는 '이날은 공휴일', '새 매장이 시범 개점' 같은 설명을 함께 넣을 수 있어요. 아마존은 오스트리아의 부활절 월요일 전력 수요 예측에서 오차가 53% 줄었다고 소개했고, 주요 예측 평가 세 곳(fev-bench, GIFT-Eval, TIME)에서 가장 큰 모델이 1위를 했다고 밝혔어요.",
        "수요 예측이나 재고·인력 계획을 맡은 팀이라면, 담당자가 아는 사정을 예측에 반영하는 길이 생긴 셈이에요. 모델은 허깅페이스와 깃허브에서 받을 수 있어요. 다만 아직 주의할 점이 있어요. 글 맥락 효과를 잰 평가는 아마존이 직접 만든 것이고, 소개된 예시 세 가지 중 두 가지(신규 매장, 클라우드 이전)는 모의 자료예요. 실제로 쓰려면 글을 모델이 이해하는 표현으로 바꿔 주는 별도 언어 모델과 개발 작업이 필요해요."
      ],
      "category": "new-tech",
      "isNewTech": true,
      "company": "Amazon",
      "selectionReason": "[신기술·혁신] 예측 모델을 글로 조정하는 새 방식. 오픈 가중치이고 수요·재고 계획 실무와 닿아 있음"
    },
    {
      "id": 5,
      "media": {
        "type": "image",
        "src": "/images/news/2026-12-1w/item-5-64200e79.png",
        "alt": "웹 작업 성공률(Online-Mind2Web)을 모델 크기별로 비교한 그래프: MolmoWeb 2의 4B·9B·27B가 비슷한 크기의 다른 모델보다 높음",
        "width": 1600,
        "height": 1210,
        "credit": "Ai2",
        "creditUrl": "https://allenai.org/blog/molmoweb2"
      },
      "readTime": "2분 컷",
      "source": "Ai2 Blog",
      "sourceUrl": "https://allenai.org/blog/molmoweb2",
      "title": "Ai2 MolmoWeb 2, 화면을 보고 웹을 대신 다루는 오픈 에이전트",
      "subtitle": "실제 웹사이트에서 시행착오로 배우게 했더니 긴 작업을 끝까지 마치는 비율이 올랐어요.",
      "bullets": [
        "브라우저 화면을 보고 클릭·입력을 대신하는 에이전트로, 모델 가중치와 학습 자료가 공개됐어요.",
        "긴 웹 작업 평가(Odysseys)에서 완벽히 끝낸 비율이 37.8%에서 46.0%로 올랐다고 해요.",
        "데모 사이트에서 설치 없이 시험해 볼 수 있어요."
      ],
      "body": [
        "미국 비영리 연구소 Ai2가 웹 브라우저를 사람처럼 보고 조작하는 에이전트 MolmoWeb 2를 공개했어요. 이전과 달라진 점은 학습 방식이에요. 첫 버전은 사람이 한 시연을 따라 배웠지만, 이번에는 실제 웹사이트에서 직접 해 보고 결과로 배우는 강화학습을 더했어요. 가장 큰 27B 모델은 여러 단계를 거치는 긴 작업 평가(Odysseys)에서 46.0%를 완벽히 끝냈고, Ai2는 이 수치가 Claude Opus 4.6의 보고값 44.5%보다 높다고 밝혔어요. 해서는 안 되는 요청을 거절하는 비율도 95.5%로 올랐다고 해요.",
        "여러 사이트를 오가며 정보를 찾고 양식을 채우는 반복 업무를 맡기려는 팀, 그리고 이런 에이전트를 자체 서버에서 돌리려는 조직이 살펴볼 만해요. 데모(molmoweb.allen.ai)와 코드, 모델이 모두 공개돼 있어요. 다만 아직 안 되는 것도 분명해요. 긴 작업의 절반 이상은 여전히 완벽히 끝내지 못하고, Ai2도 웹사이트가 계속 바뀌고 평가 방식에 따라 결과가 달라질 수 있다고 적었어요. 비교 수치는 Ai2가 정리한 것이고, 라이선스는 글에 나와 있지 않아 업무에 쓰기 전에 확인이 필요해요."
      ],
      "category": "new-tech",
      "isNewTech": true,
      "company": "Ai2 (Allen Institute for AI)",
      "selectionReason": "[신기술·혁신] 웹을 대신 조작하는 오픈 에이전트가 강화학습으로 향상. 데모로 직접 확인 가능"
    },
    {
      "id": 6,
      "media": {
        "type": "image",
        "src": "/images/news/2026-12-1w/item-6-1e0c8611.png",
        "alt": "Muse Charm 기기 화면에 비서 캐릭터가 보이고, 열쇠고리처럼 가방에 매단 모습(공식 영상 한 장면)",
        "width": 1600,
        "height": 900,
        "credit": "Meta Newsroom",
        "creditUrl": "https://about.fb.com/news/2026/12/meet-muse-charm-the-on-the-go-device-made-just-for-your-muse/"
      },
      "readTime": "1분 컷",
      "source": "Meta Newsroom",
      "sourceUrl": "https://about.fb.com/news/2026/12/meet-muse-charm-the-on-the-go-device-made-just-for-your-muse/",
      "title": "메타, AI 비서 전용 기기 'Muse Charm' 299달러에 공개",
      "subtitle": "버튼을 누르고 말하거나 보여 주면 개인 AI 비서 Muse에게 일을 넘기는 작은 기기예요.",
      "bullets": [
        "휴대전화나 AI 안경 없이도 메타의 개인 비서 Muse를 부를 수 있는 전용 기기예요.",
        "2인치 화면과 5G, 앞뒤 카메라를 갖췄고 가격은 299달러예요.",
        "미국에서만, 만 18세 이상에게 한정 수량으로 팔아요."
      ],
      "body": [
        "메타가 12월 3일 개인 AI 비서 Muse를 위한 첫 전용 기기 Muse Charm을 소개했어요. 이전과 달라진 점은 비서를 부르는 방식이에요. 지금까지 Muse는 휴대전화, 컴퓨터, AI 안경에서 썼는데, 이제 버튼 하나를 누르고 말하거나 카메라로 보여 주는 것만으로 일을 맡길 수 있어요. 2인치 OLED 화면, 지문 센서, 5G·와이파이·블루투스, 앞(500만 화소)·뒤(900만 화소) 카메라, 스피커를 갖췄고 배터리는 최대 24시간 간다고 해요. 카메라는 사용자가 사진을 요청하거나 화면을 누를 때만 찍는다고 메타는 설명했어요.",
        "앱이나 알림에 시선을 뺏기지 않고 비서에게만 일을 넘기고 싶은 사람을 겨냥한 제품이에요. 다만 아직 한국에서는 살 수 없어요. 판매는 미국 한정이고 첫 생산분은 수량이 제한돼요. 12개월치 버라이즌 5G 서비스가 포함되지만 그 뒤에는 유료 요금제가 필요해요. 한국 출시 계획은 글에 없어요."
      ],
      "category": "new-tech",
      "isNewTech": true,
      "company": "Meta",
      "selectionReason": "[신기술] AI 에이전트 전용 하드웨어라는 새 제품 형태의 첫 공개. 한국 미출시라 동향 소개로 다룸"
    },
    {
      "id": 7,
      "media": {
        "type": "image",
        "src": "/images/news/2026-12-1w/item-7-44ca605d.png",
        "alt": "ChatGPT 닷츠 화면: 진행 중인 일을 목록으로 보여 주고, 배송 지연 상황과 처리 단계를 정리한 모습",
        "width": 1600,
        "height": 900,
        "credit": "OpenAI",
        "creditUrl": "https://openai.com/index/bringing-dots-to-more-people-in-chatgpt/"
      },
      "readTime": "2분 컷",
      "source": "OpenAI News",
      "sourceUrl": "https://openai.com/index/bringing-dots-to-more-people-in-chatgpt/",
      "title": "ChatGPT 비서 '닷츠', 플러스 요금제로 확대…국내 8개사 연동",
      "subtitle": "대화가 끝난 뒤에도 맡은 일을 이어 가는 비서 기능을 이제 플러스 이용자도 쓸 수 있어요.",
      "bullets": [
        "닷츠가 전 세계 ChatGPT 플러스 요금제로 넓어졌어요.",
        "AI타임스에 따르면 올리브영·무신사 등 국내 8개 서비스와 연동되고, 국내 플러스 이용자에게 3일부터 순차 적용돼요.",
        "대신 결제해 주는 월렛은 미국 한정이고, 국내에서는 결제를 직접 해야 해요."
      ],
      "body": [
        "OpenAI가 12월 2일, 맡긴 일을 계속 챙기는 개인 비서 기능 닷츠(dots)를 ChatGPT 플러스 요금제까지 넓힌다고 발표했어요. 닷츠는 요금 인상을 알려 주거나 매물을 지켜보는 식으로 사용자가 묻기 전에 먼저 돕는 기능이에요. 이번에 유럽경제지역·영국·스위스로도 제공 지역이 넓어졌고, 플러스·프로·비즈니스 요금제에는 한시적으로 늘린 사용량이 적용돼요. 엔터프라이즈는 2027년 1월 13일까지 추가 요금 없이 써 볼 수 있고 14일부터 과금돼요.",
        "국내 소식은 AI타임스 보도로 확인돼요. 올리브영, 무신사, NOL, G마켓, 컬리, 요기요, 교보문고, 하나투어 여덟 곳이 연동돼 대화로 상품을 찾고 장바구니에 담을 수 있고, 국내 플러스 이용자에게는 3일부터 순차 적용된다고 해요. 최종 구매 확정과 결제는 각 서비스에서 직접 해야 해요. 카드 정보를 숨긴 채 결제까지 맡기는 월렛 기능은 미국 플러스·프로 이용자 한정이에요. 순차 적용이라 아직 안 보일 수 있고, 늘어난 사용량이 언제까지인지는 공개되지 않았어요."
      ],
      "category": "product",
      "isNewTech": false,
      "company": "OpenAI",
      "selectionReason": "[제품·한국] 플러스 요금제 확대와 국내 8개사 연동으로 독자가 이번 주부터 써 볼 수 있음"
    },
    {
      "id": 8,
      "media": {
        "type": "image",
        "src": "/images/news/2026-12-1w/item-8-db269b5a.jpg",
        "alt": "Claude 애플워치 앱 화면: 생각하는 중 상태와 마이크, 닫기 버튼",
        "width": 2400,
        "height": 1260,
        "credit": "Anthropic",
        "creditUrl": "https://claude.com/changelog/claude-comes-to-apple-watch"
      },
      "readTime": "1분 컷",
      "source": "Claude 변경 기록",
      "sourceUrl": "https://claude.com/changelog/claude-comes-to-apple-watch",
      "title": "Claude, 애플워치에서도 쓸 수 있어요…무료 플랜 포함",
      "subtitle": "손목에서 음성 대화를 시작하고, Claude가 요청한 작업 승인도 바로 할 수 있어요.",
      "bullets": [
        "무료를 포함한 모든 요금제에서 애플워치용 Claude를 쓸 수 있어요.",
        "새 음성 대화를 시작하거나 작업 승인을 손목에서 처리해요.",
        "엔터프라이즈는 기본으로 꺼져 있어 소유자가 켜야 해요."
      ],
      "body": [
        "Anthropic이 12월 1일 Claude 앱을 애플워치로 넓혔어요. 걸으면서 저녁 메뉴를 묻는 것처럼 휴대전화를 꺼내지 않고 음성 대화를 시작할 수 있고, Claude가 진행 중인 작업의 승인 요청도 시계에서 처리할 수 있어요. 무료, Pro, Max, Ultra, Team, Enterprise 모든 요금제가 대상이에요.",
        "쓰려면 아이폰의 Claude 앱을 업데이트한 뒤 아이폰을 가까이 두고 시계에서 Claude를 열면 돼요. 보이지 않으면 아이폰의 Watch 앱에서 설치해요. 회사 계정이라면 확인할 점이 있어요. 엔터프라이즈는 출시 시점에 기본으로 꺼져 있고, HIPAA를 켠 조직 등 일부 조직은 쓸 수 없어요. 지원 국가와 필요한 watchOS 버전은 공지에 나와 있지 않아요."
      ],
      "category": "product",
      "isNewTech": false,
      "company": "Anthropic",
      "selectionReason": "[제품] 무료 플랜 포함 전 요금제 대상. 독자가 이번 주부터 바로 쓸 수 있는 변화"
    },
    {
      "id": 9,
      "media": {
        "type": "image",
        "src": "/images/news/2026-12-1w/item-9-634192a6.png",
        "alt": "FLEURS 64개 언어 단어 오류율 비교 막대 그래프: MAI-Transcribe 2.5가 4.5%로 가장 낮음",
        "width": 999,
        "height": 433,
        "credit": "Microsoft Tech Community",
        "creditUrl": "https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/mai-transcribe-2-5-1-on-multilingual-accuracy-and-speed-at-0-10-per-hour-of-audi/4578746"
      },
      "readTime": "1분 컷",
      "source": "Microsoft Foundry Blog",
      "sourceUrl": "https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/mai-transcribe-2-5-1-on-multilingual-accuracy-and-speed-at-0-10-per-hour-of-audi/4578746",
      "title": "MS 받아쓰기 모델 MAI-Transcribe-2.5, 음성 1시간에 0.10달러",
      "subtitle": "회의 녹음을 글로 옮기는 모델의 새 버전이 공개 미리보기로 나왔어요.",
      "bullets": [
        "음성 1시간을 글로 옮기는 값이 0.10달러예요.",
        "65개 언어를 지원하고, 회의에서 누가 말했는지 가리는 오류를 이전 버전보다 66% 줄였다고 해요.",
        "회사 용어 같은 낱말을 최대 1만 개까지 미리 알려 줄 수 있어요."
      ],
      "body": [
        "마이크로소프트가 12월 3일 음성 받아쓰기 모델 MAI-Transcribe-2.5를 공개 미리보기로 내놓았어요. 이전과 달라진 점은 속도와 화자 구분이에요. 마이크로소프트는 이전 버전(MAI-Transcribe-2)보다 2배 빠르고, 여러 사람이 섞여 말하는 회의에서 화자 구분 오류율을 66% 줄였다고 밝혔어요. 다국어 평가(FLEURS)에서는 64개 언어 평균 단어 오류율 4.5%로 1위라고 소개했어요. 사내 용어나 고유명사를 최대 1만 개까지 등록해 잘 알아듣게 하는 기능도 있어요.",
        "회의록, 인터뷰, 자막처럼 녹음을 글로 바꾸는 일이 많은 팀에 비용을 낮출 선택지예요. 다만 아직 주의할 점이 있어요. 일반 사용자용 앱이 아니라 Azure Speech(Microsoft Foundry), OpenRouter, Vercel을 통해 쓰는 개발자용 서비스이고, 미리보기 단계예요. 글에는 한국어 성능이 따로 나와 있지 않고, 1시간 음성을 6초 안에 처리한다는 속도는 회사 내부 측정값이에요."
      ],
      "category": "product",
      "isNewTech": true,
      "company": "Microsoft",
      "selectionReason": "[제품·신기술] 받아쓰기 새 모델이 가격·오류율 수치와 함께 공개. 회의록 업무와 직접 닿음"
    },
    {
      "id": 10,
      "media": {
        "type": "image",
        "src": "/images/news/2026-12-1w/item-10-5cc20479.jpg",
        "alt": "SCSP 보고서의 정책 권고를 교육 경로, 근로자 적응, 번영 확대, 데이터, AI 접근 다섯 영역별로 정리한 그림",
        "width": 1600,
        "height": 1035,
        "credit": "SCSP",
        "creditUrl": "https://www.prnewswire.com/news-releases/bipartisan-task-force-releases-final-report-on-ai-and-the-future-of-work-urging-cross-sector-action-within-24-months-302955632.html"
      },
      "readTime": "2분 컷",
      "source": "SCSP 보도자료 (PR Newswire)",
      "sourceUrl": "https://www.prnewswire.com/news-releases/bipartisan-task-force-releases-final-report-on-ai-and-the-future-of-work-urging-cross-sector-action-within-24-months-302955632.html",
      "title": "미국 초당적 태스크포스 'AI와 일자리' 최종 보고서 발표",
      "subtitle": "AI로 인한 대량 실업은 확인되지 않았지만, 신호는 해고보다 채용에서 먼저 나타난다고 봤어요.",
      "bullets": [
        "근로자의 약 45%가 생성형 AI를 쓰지만, AI가 돕는 업무 시간은 6.3%에 그친다고 해요.",
        "전국 자료에서 AI로 인한 대량 실업은 보이지 않는다고 정리했어요.",
        "정책 권고를 내고 앞으로 12~24개월 안에 실행하자고 촉구했어요."
      ],
      "body": [
        "미국의 비영리 단체 SCSP가 12월 2일 'AI와 일의 미래 태스크포스'의 최종 보고서를 발표했어요. 공화당 마이크 라운즈, 민주당 마크 워너 상원의원과 엔비디아 공동창업자 크리스 말라초스키, SCSP 대표가 공동의장을 맡았어요. 보도자료에 따르면 근로자의 약 45%가 생성형 AI를 쓰지만 AI가 돕는 업무 시간은 6.3%예요. 전국 자료에서 AI로 인한 대량 실업은 나타나지 않았고, 초기 신호는 해고가 아니라 채용에서 보인다고 했어요. AI에 많이 노출된 직군에서 신입 기회가 줄고 있는지는 아직 결론이 나지 않았다고 적었어요.",
        "보고서는 더 나은 자료, AI 접근성, 교육 경로, 근로자 적응, 번영의 확산 다섯 갈래로 정책 권고를 담았어요. 노동부가 이끄는 AI 노동시장 자료 협력체, 평생학습 계좌, 청년 고용 격차 같은 지표에 따라 가동되는 지원 제도 등이 들어 있어요. 읽을 때 감안할 점도 있어요. 미국 상황을 다룬 보고서이고, AI 반도체 기업 엔비디아가 함께 이름을 올린 태스크포스예요. 보도자료의 통계에는 출처가 따로 적혀 있지 않아요."
      ],
      "category": "society",
      "isNewTech": false,
      "company": "SCSP",
      "selectionReason": "[사회] AI와 일자리에 대해 수치로 정리한 초당적 보고서. 과장 없이 현황을 짚어 독자 관심과 맞음"
    },
    {
      "id": 11,
      "media": {
        "type": "image",
        "src": "/images/news/2026-12-1w/item-11-4b40839b.png",
        "alt": "AI 시스템을 노린 공격 시도가 올해 1분기에서 3분기 사이 약 800% 늘었다는 막대 그래프",
        "width": 1320,
        "height": 743,
        "credit": "Amazon News",
        "creditUrl": "https://www.aboutamazon.com/news/aws/aws-madpot-ai-threat-intelligence"
      },
      "readTime": "2분 컷",
      "source": "About Amazon (AWS)",
      "sourceUrl": "https://www.aboutamazon.com/news/aws/aws-madpot-ai-threat-intelligence",
      "title": "AWS \"AI 취약점 노린 공격 시도, 두 분기 새 약 800% 증가\"",
      "subtitle": "인터넷에 열어 둔 AI 서버와 MCP 서버가 공격자들이 가장 빠르게 늘려 가는 표적이라는 조사예요.",
      "bullets": [
        "알려진 AI 취약점을 노린 시도가 2026년 1분기 약 68만 건에서 3분기 620만 건으로 늘었어요.",
        "새 AI 시스템이 공격 시도를 처음 받기까지 걸린 시간의 중앙값은 107분이었어요.",
        "AI 서버와 MCP 서버는 인증 없이 인터넷에 열어 두지 말라고 권고했어요."
      ],
      "body": [
        "AWS가 12월 3일 자사의 미끼 서버망 MadPot으로 12개월간 관찰한 결과를 공개했어요. 알려진 AI 취약점을 겨냥한 공격 시도는 2026년 1분기 약 68만 건에서 3분기 620만 건으로 약 800% 늘었고, 같은 기간 다른 기술을 노린 시도는 약 80% 늘었다고 해요. 올해 관찰된 AI 대상 공격 기법의 70% 이상은 이전에 본 적 없는 것이었어요. 주된 표적은 직접 운영하는 AI 추론 서버, 모델 게이트웨이, AI와 사내 도구를 잇는 MCP 서버였고, 목적은 클라우드 인증 정보 탈취와 AI 연산 자원 도용으로 추정됐어요.",
        "회사에서 AI 도구를 사내 시스템에 연결해 쓰는 팀이라면 점검 목록으로 삼을 만해요. AWS는 AI 서비스를 열기 전에 인증과 최소 권한을 적용할 것, 에이전트가 쓰는 도구는 검증되지 않은 코드처럼 다루고 승인된 출처와 버전만 쓸 것을 권했어요. 다만 이 수치는 미끼 서버에서 잰 것이라 실제 피해 규모와는 달라요. AWS는 미끼 MCP 서버에 침입한 한 사례를 자율 AI 에이전트로 평가했지만 확신 수준은 '중간'이라고 밝혔고, 원자료는 공개하지 않았어요. 권고 일부는 자사 제품 안내이기도 해요."
      ],
      "category": "society",
      "isNewTech": false,
      "company": "Amazon Web Services",
      "selectionReason": "[사회·보안] AI 도구를 사내에 연결해 쓰는 독자에게 직접 필요한 보안 통계와 점검 항목"
    },
    {
      "id": 12,
      "media": {
        "type": "image",
        "src": "/images/news/2026-12-1w/item-12-3f0edff2.png",
        "alt": "카나나-2 오디오 인코더와 비교 모델의 한국어·영어 음성 인식 오류율 비교 그래프",
        "width": 800,
        "height": 400,
        "credit": "카카오",
        "creditUrl": "https://www.kakaocorp.com/page/detail/12215"
      },
      "readTime": "2분 컷",
      "source": "카카오 보도자료",
      "sourceUrl": "https://www.kakaocorp.com/page/detail/12215",
      "title": "카카오, 한국어 음성 인식용 오디오 인코더 2종 오픈소스 공개",
      "subtitle": "실시간 대화부터 긴 녹음까지 다루는 'Kanana-2-audio-encoder'를 허깅페이스에 올렸어요.",
      "bullets": [
        "약 6억 파라미터의 Medium Plus와 약 1억 2천만 파라미터의 Tiny 두 가지예요.",
        "실시간 환경 한국어 음성 인식에서 글자 오류율이 6.52%, 7.69%였다고 해요.",
        "조건을 지키면 상업적으로도 쓸 수 있는 카나나 오픈 라이선스예요."
      ],
      "body": [
        "카카오가 12월 4일 자체 개발한 오디오 인코더 'Kanana-2-audio-encoder' 2종을 허깅페이스에 공개했어요. 오디오 인코더는 AI가 사람 말소리를 알아듣게 해 주는 부품이에요. 이전과 달라진 점은 외부 인코더의 구조나 학습된 가중치에 기대지 않고 자체 언어모델 Kanana-2를 바탕으로 만들었다는 것, 그리고 한 번에 처리하는 소리 길이를 80ms부터 30초까지 조절할 수 있어 실시간 대화와 긴 녹음 파일을 모두 다룬다는 거예요. 카카오는 80ms 단위 실시간 환경의 한국어 음성 인식에서 Medium Plus의 글자 오류율이 6.52%로, 비교 모델 중 가장 좋았던 엔비디아 Nemotron-3.5보다 약 68% 낮았다고 밝혔어요.",
        "한국어 음성 서비스나 회의 받아쓰기 도구를 만드는 팀이 직접 가져다 쓸 수 있는 재료가 늘었어요. 10분짜리 음성을 처리하는 실험에서는 기존 구조보다 처리 시간이 47.5%, 최대 메모리 사용량이 21.9% 줄었다고 해요. 다만 이것은 완성된 앱이 아니라 음성 AI를 만드는 데 쓰는 구성 요소이고, 성능 수치는 카카오가 직접 잰 값이에요. 카카오는 이 인코더를 넣은 통합 모델 Kanana-o를 연내 오픈소스로 공개할 계획이에요."
      ],
      "category": "tool",
      "isNewTech": true,
      "company": "카카오",
      "selectionReason": "[도구·신기술·한국] 국내 기업이 한국어 음성 인식 부품을 상업 이용 가능한 조건으로 공개"
    },
    {
      "id": 13,
      "media": {
        "type": "image",
        "src": "/images/news/2026-12-1w/item-13-2ddbd9e1.png",
        "alt": "Granite-Docling v2와 다른 문서 변환 모델의 정확도와 처리 속도를 비교한 그래프",
        "width": 893,
        "height": 534,
        "credit": "Hugging Face Blog",
        "creditUrl": "https://huggingface.co/blog/ibm-granite/granite-docling-v2-compact-vision-language-models"
      },
      "readTime": "1분 컷",
      "source": "Hugging Face Blog",
      "sourceUrl": "https://huggingface.co/blog/ibm-granite/granite-docling-v2-compact-vision-language-models",
      "title": "IBM Granite Docling V2, 문서 한 쪽을 구조까지 살려 변환",
      "subtitle": "표와 수식, 읽는 순서를 지키며 문서를 마크다운·HTML·JSON으로 바꿔 주는 작은 오픈 모델이에요.",
      "bullets": [
        "문서 페이지를 통째로 읽어 표·수식·글의 종류와 위치, 읽는 순서를 함께 뽑아내요.",
        "정확도 중심의 2B와 속도 중심의 500M 두 가지가 Apache 2.0으로 공개됐어요.",
        "허깅페이스 체험 공간에 페이지를 올려 바로 시험해 볼 수 있어요."
      ],
      "body": [
        "IBM의 Docling 팀이 11월 30일 문서 변환 모델 Granite Docling V2를 공개했어요. 논문, 재무 보고서, 양식, 신문, 슬라이드처럼 표와 수식이 섞인 문서를 AI가 다루기 쉬운 형태로 바꿔 주는 모델이에요. 이전과 달라진 점은 정확도와 속도예요. IBM은 2B 모델이 열 가지 문서 변환 평가에서 가장 높은 정확도를 보였고, 500M 모델은 이전 모델(Granite Docling 258M)보다 빠르면서 정확도는 2B에 가깝다고 밝혔어요. 결과는 요소의 종류와 위치, 읽는 순서를 담는 공개 형식 DocLang으로 나오고, Docling 도구로 마크다운·HTML·JSON으로 바꿀 수 있어요.",
        "사내 PDF와 보고서를 AI 검색이나 요약에 넣으려고 정리하는 팀에 쓸모가 있어요. 표만, 수식만 골라 뽑는 것도 가능해요. 다만 아직 확인할 점이 있어요. 글에는 한국어를 포함해 어떤 언어를 지원하는지 나와 있지 않고, 정확도 수치도 본문에는 없이 별도 평가 페이지로 안내해요. 직접 돌리려면 개발 도구가 필요하니, 먼저 체험 공간에서 자기 문서로 시험해 보는 편이 좋아요."
      ],
      "category": "tool",
      "isNewTech": true,
      "company": "IBM",
      "selectionReason": "[도구·신기술] 문서를 구조째 변환하는 오픈 모델의 새 버전. 사내 문서 정리 업무와 맞닿음"
    },
    {
      "id": 14,
      "media": {
        "type": "image",
        "src": "/images/news/2026-12-1w/item-14-fa9a0c7f.png",
        "alt": "구글 제미나이 연말 프롬프트 사례: 선물 포장, 요리 재료 촬영, 여행 일정 문의 장면",
        "width": 1300,
        "height": 731,
        "credit": "Google AI Blog",
        "creditUrl": "https://blog.google/innovation-and-ai/products/gemini-app/holiday-trends-tips-prompts-2026/"
      },
      "readTime": "1분 컷",
      "source": "Google AI Blog",
      "sourceUrl": "https://blog.google/innovation-and-ai/products/gemini-app/holiday-trends-tips-prompts-2026/",
      "title": "구글이 공개한 연말 프롬프트: 선물, 여행, 요리 대체 재료",
      "subtitle": "제미나이 이용자들이 연말에 많이 묻는 세 가지 주제와 바로 써 볼 프롬프트를 정리했어요.",
      "bullets": [
        "선물 고르기: 받는 사람의 특징과 예산을 함께 적어 아이디어 다섯 가지를 요청해요.",
        "여행 계획: 기간, 하루 예산, 쉬어 갈 간격까지 조건으로 넣어요.",
        "요리: 지금 없는 재료를 말하고 집에 있는 것으로 바꿀 방법을 물어요."
      ],
      "body": [
        "구글이 12월 3일 제미나이 앱에서 연말에 많이 쓰이는 질문 세 가지와 예시 프롬프트를 공개했어요. 공통점은 조건을 구체적으로 적는다는 거예요. 선물은 '야외 활동을 좋아하고 웬만한 건 다 가진 아버지에게 줄 100달러 이하 선물 아이디어 5가지'처럼 받는 사람과 예산을 함께 넣고, 여러 사람 몫은 전체 예산 한도를 정해 목록으로 만들어 달라고 해요. 여행은 '6일 일정, 하루 예산 300달러, 두 시간마다 쉬어 갈 곳'처럼 기간과 비용, 원하는 흐름을 같이 적어요. 요리는 '그레이비를 만드는 중인데 육수와 전분이 없다'처럼 지금 상황과 없는 재료를 그대로 말해요.",
        "우리 상황에 맞게 바꿔 쓰면 돼요. 금액은 원화로, 받는 사람과 목적지는 실제 조건으로 바꾸고, '냉장고에 남은 재료 세 가지로 30분 안에 만들 요리 세 가지'처럼 숫자를 넣어 요청하면 답이 구체적으로 나와요. 참고로 이 글의 통계는 10월 31일부터 11월 29일까지 미국 영어 이용자 기준이라 한국의 연말 풍경과는 다를 수 있어요. 가격이나 재고, 영업시간처럼 바뀌는 정보는 예약하거나 사기 전에 직접 확인하세요."
      ],
      "category": "tip",
      "isNewTech": false,
      "company": "Google",
      "selectionReason": "[팁] 이번 주 공식 채널에 나온 따라 하기 쉬운 프롬프트. 조건을 구체적으로 적는 법을 보여 줌"
    }
  ],
};

const rawWeek = {
  ...baseWeek,
  // 건수 문구는 항목 수에서 만든다. 완독 시간은 에디터가 직접 적는다(자동 계산하지 않음).
  description: `${DESCRIPTION} 이번 주 실무 소식 ${baseWeek.items.length}가지를 정리했어요.`,
  readMinutes: 12,
};

/** 모듈 로드 시 스키마로 검증하고 동결한다. */
export const WEEK_2026_12_1W: NewsWeek = deepFreeze(newsWeekSchema.parse(rawWeek));

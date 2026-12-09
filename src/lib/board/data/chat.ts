import type { BoardPostSeed } from "./seed-type";

/** 잡담 분류 시드. */
export const CHAT_POSTS: readonly BoardPostSeed[] = [
  {
    id: 3,
    category: "chat",
    title: "처음 가입했어요, 인사드립니다",
    author: "새벽두시",
    postedAt: "2026-11-20T22:10",
    views: 214,
    likes: 6,
    commentCount: 9,
    body: [
      "AI는 이름만 들어 봤고 한 번도 제대로 써 본 적이 없어서 용기 내서 가입했어요. 잘 부탁드립니다.",
    ],
  },
  {
    id: 12,
    category: "chat",
    title: "코스 완주하신 분들 어떻게 복습하세요?",
    author: "늦깎이학생",
    postedAt: "2026-11-27T20:15",
    views: 391,
    likes: 17,
    commentCount: 15,
    body: [
      "강의는 다 들었는데 며칠 지나니 반은 잊어버렸어요. 다들 복습은 어떻게 하시는지 궁금합니다.",
    ],
  },
  {
    id: 19,
    category: "chat",
    title: "아침에 가장 먼저 해보는 프롬프트 있나요?",
    author: "월요병환자",
    postedAt: "2026-12-02T10:30",
    views: 540,
    likes: 12,
    commentCount: 18,
    body: [
      "저는 출근해서 오늘 할 일을 두서없이 적고 우선순위를 매겨 달라고 하는 걸로 시작합니다. 다른 분들의 아침 루틴이 궁금해요.",
    ],
  },
  {
    id: 29,
    category: "chat",
    title: "프롬핏 덕분에 팀장님께 칭찬받았어요",
    author: "막내사원",
    postedAt: "2026-12-05T21:25",
    views: 612,
    likes: 47,
    commentCount: 22,
    body: [
      "보고서 요약 프롬프트를 배워서 써 봤는데 '이번엔 읽기 편하다'는 말을 들었어요. 처음 들어 본 칭찬이라 여기에 자랑합니다.",
    ],
  },
  {
    id: 34,
    category: "chat",
    title: "코스 7강까지 끝냈습니다",
    author: "느린거북",
    postedAt: "2026-12-07T17:40",
    views: 288,
    likes: 31,
    commentCount: 20,
    body: [
      "하루에 한 강씩 듣다 보니 어느새 7강이네요. 느리지만 꾸준히 해 보겠습니다. 응원해 주세요.",
    ],
  },
  {
    id: 39,
    category: "chat",
    title: "다들 Claude랑 ChatGPT 중에 뭐 쓰세요?",
    author: "데이터쪼렙",
    postedAt: "2026-12-08T18:10",
    views: 902,
    likes: 24,
    commentCount: 48,
    body: [
      "저는 글쓰기는 Claude, 검색이나 이미지가 필요하면 ChatGPT를 쓰는데 정해진 기준이 있는 건 아니에요. 다른 분들은 어떤 걸 주로 쓰시나요?",
    ],
  },
];

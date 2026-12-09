import type { BoardPostSeed } from "./seed-type";

/** 만든 것 자랑 분류 시드. */
export const SHOWCASE_POSTS: readonly BoardPostSeed[] = [
  {
    id: 9,
    category: "showcase",
    title: "독서 노트 정리 프롬프트 모음 공유합니다",
    author: "책벌레수연",
    postedAt: "2026-11-25T19:20",
    views: 842,
    likes: 38,
    commentCount: 12,
    body: [
      "읽은 책마다 메모가 흩어져 있어서, 메모를 붙여 넣으면 인상 깊은 문장, 내 생각, 실천할 것 세 칸으로 나눠 주는 프롬프트를 만들었어요. 그걸 책 종류별로 다섯 개 정도로 묶었습니다.",
      "소설용과 자기계발서용이 따로 있는데 소설은 인물 관계 정리가 추가됩니다. 필요하신 분들 써 보세요.",
    ],
  },
  {
    id: 18,
    category: "showcase",
    title: "동아리 회의 요약 봇 만들어 봤어요",
    author: "동아리총무",
    postedAt: "2026-12-01T17:45",
    views: 513,
    likes: 21,
    commentCount: 7,
    body: [
      "회의 녹음 글을 붙이면 결정된 것, 할 일, 다음 모임 일정만 뽑아 주는 GPT를 만들었습니다. 코딩은 전혀 안 했고 지시문만 정리해서 넣었어요.",
      "총무 일이 반으로 줄었다고 다들 좋아하네요.",
    ],
  },
  {
    id: 25,
    category: "showcase",
    title: "주간 식단표 만들어 주는 프롬프트 써 봤어요",
    author: "자취생민수",
    postedAt: "2026-12-04T20:00",
    views: 724,
    likes: 33,
    commentCount: 14,
    body: [
      "냉장고에 있는 재료를 적으면 한 주 식단표와 장볼 목록을 같이 만들어 줍니다. 혼자 사는 사람이라 재료가 남지 않게 겹쳐 쓰라는 조건을 넣었어요.",
      "이번 주 식단대로 먹어 봤는데 생각보다 맛있었습니다.",
    ],
  },
  {
    id: 32,
    category: "showcase",
    title: "엑셀 수식 설명해 주는 GPT 만들어 봤어요",
    author: "회계팀막내",
    postedAt: "2026-12-06T18:20",
    views: 1377,
    likes: 64,
    commentCount: 26,
    body: [
      "선배가 만든 엑셀 파일을 넘겨받았는데 수식이 너무 복잡해서 직접 도우미를 만들었어요. 수식을 붙이면 한 줄씩 무슨 일을 하는지 쉬운 말로 풀어 줍니다.",
      "회사 데이터는 넣지 않고 수식만 붙이도록 안내 문구를 넣어 뒀습니다. 링크는 댓글에 남길게요.",
    ],
  },
  {
    id: 40,
    category: "showcase",
    title: "가계부 정리 프롬프트를 템플릿으로 묶었어요",
    author: "yuna_k",
    postedAt: "2026-12-08T20:30",
    views: 1530,
    likes: 96,
    commentCount: 31,
    body: [
      "카드 내역을 복사해서 붙이면 분류별로 합계를 내고, 이번 달에 줄일 만한 항목을 알려 주는 프롬프트들을 한 세트로 묶었습니다.",
      "계좌번호나 카드번호는 지우고 쓰도록 안내를 맨 위에 적어 뒀어요. 쓰다가 고치고 싶은 부분 있으면 댓글 주세요.",
    ],
  },
];

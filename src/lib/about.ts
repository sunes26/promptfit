/**
 * /about(프롬핏 소개) 화면 문구. 사이트에 실제로 있는 기능과 정책 문서에 적힌 사실만 쓴다.
 * 수치(강의 수·시간)는 여기 적지 않고 코스 데이터에서 계산한다.
 */

export interface AboutLink {
  readonly href: string;
  readonly label: string;
}

export interface AboutOffer {
  readonly title: string;
  readonly text: string;
  readonly link: AboutLink;
}

export interface AboutPrinciple {
  readonly title: string;
  readonly text: string;
}

export interface FaqItem {
  readonly question: string;
  readonly answer: string;
}

export const ABOUT_TITLE = "프롬핏 소개";

export const ABOUT_DESCRIPTION =
  "프롬핏은 ChatGPT·Claude·Gemini 같은 AI 도구를 일과 생활에 쓰는 법을 한국어로 차근차근 알려 주는 무료 학습 사이트예요. 무엇을 배우는지, 코스 구성, 운영 주체와 문의처를 소개해요.";

export const ABOUT_HEADLINE = "AI를 처음 쓰는 사람을 위한 무료 학습 사이트";

export const ABOUT_LEAD =
  "프롬핏은 ChatGPT·Claude·Gemini 같은 AI 도구를 일과 생활에 쓰는 법을 한국어로 차근차근 알려 주는 곳이에요. 강의, 도구 가이드, 프롬프트 템플릿을 모두 무료로 볼 수 있고, 강의는 가입하지 않아도 읽을 수 있어요.";

export const ABOUT_OFFERS: readonly AboutOffer[] = [
  {
    title: "학습 코스",
    text: "초급부터 고급까지 순서대로 듣는 코스예요. 강의마다 직접 해 보는 실습과 확인 퀴즈가 있어요.",
    link: { href: "/courses", label: "코스 보기" },
  },
  {
    title: "AI 도구 가이드",
    text: "ChatGPT·Claude·Gemini의 기능, 요금, 설정을 도구별로 정리했어요.",
    link: { href: "/guides", label: "가이드 보기" },
  },
  {
    title: "프롬프트 템플릿",
    text: "회의록, 보고서, 긴 문서 요약처럼 자주 하는 일에 바로 복사해 쓰는 템플릿이에요.",
    link: { href: "/prompts", label: "템플릿 보기" },
  },
];

/** "그 밖에" 줄에 거는 링크. 실제로 있는 경로만. */
export const ABOUT_MORE_LINKS: readonly AboutLink[] = [
  { href: "/connectors", label: "커넥터" },
  { href: "/mcp", label: "MCP" },
  { href: "/skills", label: "스킬" },
  { href: "/news", label: "주간 AI 소식" },
  { href: "/glossary", label: "AI 용어 풀이" },
  { href: "/board", label: "게시판" },
];

export const ABOUT_PRINCIPLES: readonly AboutPrinciple[] = [
  { title: "직접 해 보고 써요", text: "글마다 직접 실행해 확인한 날짜(마지막 확인)를 함께 적어요." },
  { title: "쉬운 말로 써요", text: "어려운 말은 처음 나올 때 풀어 쓰고, AI 용어 풀이에 따로 모아 뒀어요." },
  {
    title: "공식 파트너가 아니에요",
    text: "도구 이름과 로고는 각 회사의 상표예요. 프롬핏은 특정 회사의 공식 파트너가 아니에요.",
  },
];

/** 운영 주체 표기. 개인정보처리방침의 보호책임자 표기(운영자(대표))와 같게 쓴다. */
export const ABOUT_OPERATOR = "운영자(대표)";

/** 화면의 '자주 묻는 질문'과 FAQPage JSON-LD가 같은 배열을 쓴다(문구가 어긋나지 않게). */
export const ABOUT_FAQ: readonly FaqItem[] = [
  {
    question: "정말 무료인가요?",
    answer:
      "네. 강의, 가이드, 템플릿을 모두 무료로 볼 수 있어요. 고급 코스의 일부 강은 실습 도구의 유료 플랜이 필요할 수 있는데, 그런 강은 강의 머리에 표시하고 무료로 따라 하는 길을 함께 알려 줘요.",
  },
  {
    question: "가입해야 하나요?",
    answer:
      "강의 보기, 문의하기, 오류 제보, 강의 요청은 가입하지 않아도 할 수 있어요. 게시판에 글이나 댓글을 쓰려면 회원 가입이 필요해요.",
  },
  {
    question: "어디서부터 시작하면 되나요?",
    answer:
      "AI를 처음 쓴다면 초급 코스 1강부터 시작하세요. 이미 조금 써 봤다면 5문항 진단으로 시작할 강을 고를 수 있어요.",
  },
  {
    question: "내용이 틀렸으면 어떻게 알리나요?",
    answer: "가이드 글 아래 '정보가 틀렸어요' 버튼이나 문의하기로 알려 주세요. 확인한 뒤 고쳐요.",
  },
];

/**
 * 가이드 묶음. 주소(/guides/<묶음>/<slug>)와 목록 화면의 칸을 정한다.
 * 도구 태그(tools)와는 다르다: basics 묶음의 글은 여러 도구를 다룰 수 있다.
 * 클라이언트 부품에서도 쓰므로 server-only 코드를 import하지 않는다.
 */
export const GUIDE_GROUPS = ["chatgpt", "claude", "gemini", "basics", "etc"] as const;

export type GuideGroupId = (typeof GUIDE_GROUPS)[number];

export const GUIDE_GROUP_LABEL: Record<GuideGroupId, string> = {
  chatgpt: "ChatGPT",
  claude: "Claude",
  gemini: "Gemini",
  basics: "AI 기초",
  etc: "기타",
};

export const GUIDE_GROUP_DESCRIPTION: Record<GuideGroupId, string> = {
  chatgpt: "OpenAI가 만든 대화형 AI. 처음 시작하기 가장 쉬워요.",
  claude: "Anthropic이 만든 AI. 긴 문서 읽기와 글쓰기에 강해요.",
  gemini: "구글이 만든 AI. 지메일·문서와 바로 이어져요.",
  basics: "도구와 상관없이 알아 두면 좋은 것. 프롬프트, 용어, 확장 기능, 도구 고르기를 다뤄요.",
  etc: "그 밖의 AI 서비스. 도구마다 잘하는 일이 달라요.",
};

export function isGuideGroup(value: string): value is GuideGroupId {
  return (GUIDE_GROUPS as readonly string[]).includes(value);
}

export function guidePath(guide: { group: GuideGroupId; slug: string }): string {
  return `/guides/${guide.group}/${guide.slug}`;
}

export function guideGroupPath(group: GuideGroupId): string {
  return `/guides/${group}`;
}

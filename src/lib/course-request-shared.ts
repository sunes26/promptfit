/* 클라이언트에서도 쓰는 요청 폼 상수. zod를 끌어오지 않도록 스키마와 분리한다. */

/** 요청 폼에서 고를 수 있는 AI 도구. 폼과 서버가 같은 목록을 쓴다. */
export const COURSE_REQUEST_TOOLS = [
  "ChatGPT",
  "Claude",
  "Gemini",
  "이미지·영상 AI",
  "코딩 AI",
  "잘 모르겠어요",
] as const;

export const COURSE_REQUEST_SOURCES = ["home", "courses", "lesson-complete"] as const;
export type CourseRequestSource = (typeof COURSE_REQUEST_SOURCES)[number];

export const COURSE_REQUEST_MIN = 5;
export const COURSE_REQUEST_MAX = 300;

export const COURSE_REQUEST_MESSAGES = {
  invalid: "입력한 내용을 다시 확인해 주세요.",
  tooShort: `${COURSE_REQUEST_MIN}자 이상 적어 주세요. 배우고 싶은 내용을 한 문장으로 써도 괜찮아요.`,
  tooLong: `${COURSE_REQUEST_MAX}자 안으로 줄여 주세요.`,
  hasLink: "링크는 넣을 수 없어요. 배우고 싶은 내용만 글로 적어 주세요.",
  rateLimited: "요청을 너무 자주 보내셨어요. 잠시 뒤에 다시 보내 주세요.",
  server: "요청을 보내지 못했어요. 잠시 뒤에 다시 눌러 주세요.",
  success: "요청을 받았어요. 많이 요청된 주제부터 만들게요.",
} as const;

/** http(s) 주소, www., 흔한 최상위 도메인이 붙은 주소를 링크로 본다. */
const LINK_PATTERN =
  /https?:\/\/|www\.|\b[\p{L}\p{N}-]+\.(?:com|kr|net|org|io|co|me|ly|app|dev|xyz|info|site|link)\b/iu;

export function containsLink(text: string): boolean {
  return LINK_PATTERN.test(text);
}

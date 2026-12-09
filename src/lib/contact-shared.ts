/* 클라이언트에서도 쓰는 문의 폼 상수. zod를 끌어오지 않도록 스키마와 분리한다. */

export const CONTACT_CATEGORIES = [
  { value: "question", label: "사용하다 막혔어요" },
  { value: "partnership", label: "제휴·광고" },
  { value: "privacy", label: "개인정보 요청" },
  { value: "other", label: "기타" },
] as const;

export type ContactCategory = (typeof CONTACT_CATEGORIES)[number]["value"];

export const CONTACT_CATEGORY_VALUES: readonly [ContactCategory, ...ContactCategory[]] = [
  "question",
  "partnership",
  "privacy",
  "other",
];

export const CONTACT_BODY_MIN = 5;
export const CONTACT_BODY_MAX = 3000;
export const CONTACT_EMAIL_MAX = 254;

export const CONTACT_MESSAGES = {
  invalid: "입력한 내용을 다시 확인해 주세요.",
  category: "어떤 문의인지 하나를 골라 주세요.",
  tooShort: `${CONTACT_BODY_MIN}자 이상 적어 주세요.`,
  tooLong: `${CONTACT_BODY_MAX}자 안으로 줄여 주세요.`,
  email: "답장받을 이메일 주소 형식이 맞지 않아요.",
  rateLimited: "문의를 너무 자주 보내셨어요. 잠시 뒤에 다시 보내 주세요.",
  server: "문의를 보내지 못했어요. 잠시 뒤에 다시 눌러 주세요.",
  success: "문의를 받았어요. 영업일 기준 2~3일 안에 답장할게요.",
} as const;

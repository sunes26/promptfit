/* 클라이언트에서도 쓰는 정보 오류 제보 상수. zod를 끌어오지 않도록 스키마와 분리한다. */

export const ERROR_REPORT_CATEGORIES = [
  { value: "screen", label: "화면이 바뀜", hint: "버튼 위치나 메뉴 이름이 달라요" },
  { value: "price", label: "요금·한도 변경", hint: "무료 한도, 가격이 글과 달라요" },
  { value: "feature", label: "기능 없어짐", hint: "설명한 기능을 찾을 수 없어요" },
  { value: "other", label: "기타", hint: "위에 없는 문제" },
] as const;

export type ErrorReportCategory = (typeof ERROR_REPORT_CATEGORIES)[number]["value"];

export const ERROR_REPORT_CATEGORY_VALUES: readonly [ErrorReportCategory, ...ErrorReportCategory[]] = [
  "screen",
  "price",
  "feature",
  "other",
];

export const ERROR_REPORT_MIN = 5;
export const ERROR_REPORT_MAX = 500;
export const ERROR_REPORT_MAX_LINKS = 2;

export const ERROR_REPORT_MESSAGES = {
  invalid: "입력한 내용을 다시 확인해 주세요.",
  category: "어떤 문제인지 하나를 골라 주세요.",
  tooShort: `설명이 너무 짧아요. 어느 단계에서 무엇이 다른지 ${ERROR_REPORT_MIN}자 이상 적어 주세요. 예: "1단계에 [텍스트 복사] 메뉴가 안 보여요"`,
  tooLong: `${ERROR_REPORT_MAX}자 안으로 줄여 주세요.`,
  rateLimited: "제보를 너무 자주 보내셨어요. 잠시 뒤에 다시 보내 주세요.",
  server: "제보를 보내지 못했어요. 잠시 뒤에 다시 눌러 주세요.",
  success: "고마워요. 확인 후 고칠게요.",
} as const;

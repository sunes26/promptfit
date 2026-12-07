export interface LessonLabelInput {
  order: number;
  /** 표시 번호("0", "M1", "E0"). 없으면 order를 쓴다. */
  code?: string;
  track?: "core" | "optional";
}

/**
 * 강의 번호 표시. "6강" | "0번 카드" | "선택 M1".
 * - 선택 트랙: "선택 <코드>" (코드가 없으면 order)
 * - 코드가 "0": "0번 카드"(준비 카드)
 * - 코드가 숫자: "<코드>강"
 * - 그 밖의 코드(코어인데 문자 코드): 코드 그대로
 * - 코드 없음: "<order>강"
 */
export function lessonLabel({ order, code, track = "core" }: LessonLabelInput): string {
  if (track === "optional") return `선택 ${code ?? order}`;
  if (code === undefined) return `${order}강`;
  if (code === "0") return "0번 카드";
  return /^\d+$/.test(code) ? `${code}강` : code;
}

const DIGITS_WITHOUT_BATCHIM = new Set(["2", "4", "5", "9"]);

/** 받침이 있으면 true. 한글은 유니코드로, 숫자는 읽는 소리(영·일·삼·육·칠·팔)로 본다. 그 밖의 글자는 없다고 본다. */
function hasBatchim(text: string): boolean {
  const last = text.at(-1);
  if (last === undefined) return false;
  if (/\d/.test(last)) return !DIGITS_WITHOUT_BATCHIM.has(last);
  const code = last.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

/** "6강" → "6강이", "0번 카드" → "0번 카드가", "선택 M2" → "선택 M2가" */
export function withSubjectParticle(label: string): string {
  return `${label}${hasBatchim(label) ? "이" : "가"}`;
}

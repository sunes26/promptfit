/**
 * 한국어에 맞춘 검색 토크나이저.
 * - 한글 덩어리는 글자 2개씩 겹쳐 자른다(조사가 붙어도 "회의록을" → 회의·의록·록을 에서 "회의·의록"이 맞는다).
 * - 영문·숫자 덩어리는 소문자 낱말 그대로 쓴다.
 */
const RUN = /[\p{Script=Hangul}]+|(?:(?!\p{Script=Hangul})[\p{L}\p{N}])+/gu;
const HANGUL = /^[\p{Script=Hangul}]+$/u;

export function tokenize(text: string): string[] {
  const out: string[] = [];
  const runs = text.toLowerCase().match(RUN) ?? [];
  const onlyOneRun = runs.length === 1;
  for (const run of runs) {
    if (!HANGUL.test(run)) {
      out.push(run);
      continue;
    }
    const chars = Array.from(run);
    if (chars.length === 1) {
      // 한 글자 조사("를")가 낱말에 붙어 생긴 조각은 잡음이라 버린다. 혼자 입력한 경우만 남긴다.
      if (onlyOneRun) out.push(run);
      continue;
    }
    for (let i = 0; i < chars.length - 1; i += 1) out.push(chars[i] + chars[i + 1]);
  }
  return out;
}

/** 낱말 끝 글자의 받침으로 조사를 고른다. 한글이 아니면 둘 다 보여 준다. */
function lastBatchim(word: string): number | null {
  const last = Array.from(word.trim()).pop();
  if (!last) return null;
  const code = last.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return null;
  return code % 28;
}

/** 회의록 → 을, 메일 → 을, 요약 → 을, 프롬프트 → 를 */
export function objectParticle(word: string): string {
  const b = lastBatchim(word);
  if (b === null) return "을(를)";
  return b === 0 ? "를" : "을";
}

/** 회의록 → 으로, 메일 → 로(ㄹ 받침), 프롬프트 → 로 */
export function directionParticle(word: string): string {
  const b = lastBatchim(word);
  if (b === null) return "(으)로";
  return b === 0 || b === 8 ? "로" : "으로";
}

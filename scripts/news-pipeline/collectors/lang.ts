// 아주 가벼운 언어 판별: 한글 글자 비율만 본다.
const HANGUL = /[\uAC00-\uD7A3\u3131-\u318E]/g;
const LETTER = /[A-Za-z\uAC00-\uD7A3\u3131-\u318E]/g;

export function hangulRatio(text: string): number {
  const letters = text.match(LETTER)?.length ?? 0;
  if (letters === 0) return 0;
  return (text.match(HANGUL)?.length ?? 0) / letters;
}

/** 한글이 30% 이상이면 "ko", 아니면 fallback. */
export function detectLanguage(text: string, fallback = "und"): string {
  return hangulRatio(text) >= 0.3 ? "ko" : fallback;
}

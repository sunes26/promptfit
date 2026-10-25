const HANGUL = /^[\p{Script=Hangul}]+$/u;

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** 검색어에서 강조할 낱말을 뽑는다. 한글은 끝 글자(조사)를 하나씩 떼어 본 형태도 포함한다. */
export function highlightTerms(query: string): string[] {
  const terms = new Set<string>();
  for (const word of query.toLowerCase().split(/\s+/).filter(Boolean)) {
    terms.add(word);
    if (HANGUL.test(word)) {
      const chars = Array.from(word);
      for (let n = chars.length - 1; n >= 2; n -= 1) terms.add(chars.slice(0, n).join(""));
    }
  }
  return [...terms].sort((a, b) => b.length - a.length);
}

export interface HighlightPart {
  text: string;
  match: boolean;
}

/** text를 강조 구간과 일반 구간으로 나눈다. */
export function splitHighlight(text: string, query: string): HighlightPart[] {
  const terms = highlightTerms(query);
  if (terms.length === 0 || !text) return [{ text, match: false }];
  const re = new RegExp(`(${terms.map(escapeRegExp).join("|")})`, "giu");
  return text
    .split(re)
    .filter((part) => part !== "")
    .map((part) => ({ text: part, match: terms.includes(part.toLowerCase()) }));
}

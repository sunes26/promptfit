/** 검색 결과 설명으로 쓰기에 짧은 글자 수(이보다 짧으면 이름·대상을 덧붙인다). */
export const SHORT_DESCRIPTION = 60;
/** 설명 글자 수 상한. */
export const MAX_DESCRIPTION = 150;

/** 어절 끝에 남은 쉼표·가운뎃점 같은 구두점을 뗀다. */
function trimTail(text: string): string {
  return text.replace(/[\s,:;·\-–—]+$/u, "");
}

/** limit 글자 안에서 어절 단위로 자른다. 잘린 어절이 끝에 남지 않는다. */
export function cutAtWord(text: string, limit: number): string {
  if (text.length <= limit) return text;
  if (text[limit] === " ") return trimTail(text.slice(0, limit));
  const head = text.slice(0, limit);
  const lastSpace = head.lastIndexOf(" ");
  return trimTail(lastSpace > 0 ? head.slice(0, lastSpace) : head);
}

const SENTENCE_END = /[.!?。…]$/u;

/**
 * 대상 문구를 끝맺은 문장으로 만든다.
 * "…하는 분"은 "…하는 분께 좋아요.", 이미 문장부호로 끝나면 그대로,
 * 그 밖의 명사구는 "대상: …."으로 감싼다.
 */
export function audienceSentence(forWho: string): string {
  const text = forWho.trim();
  if (SENTENCE_END.test(text)) return text;
  if (text.endsWith("분")) return `${text}께 좋아요.`;
  return `대상: ${text}.`;
}

/**
 * 항목 설명이 짧으면 "이름: 설명 대상 문장"으로 늘려 150자 안에서 돌려준다.
 * 대상 문장이 150자에 걸려 잘릴 것 같으면 잘린 조각을 남기지 않고 대상 문장을 뺀다.
 * 이미 충분히 길거나 덧붙일 대상이 없으면 설명을 그대로 쓴다.
 */
export function composeItemDescription(name: string, description: string, forWho: string | null): string {
  if (description.length >= SHORT_DESCRIPTION || !forWho?.trim()) return description;
  const base = `${name}: ${description}`;
  const full = `${base} ${audienceSentence(forWho)}`;
  if (full.length <= MAX_DESCRIPTION) return full;
  return cutAtWord(base, MAX_DESCRIPTION);
}

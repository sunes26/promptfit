export const POPULAR_SEARCHES: readonly string[] = ["회의록", "요약", "엑셀", "메일", "프롬프트"];

export function searchHref(term: string): string {
  return `/search?q=${encodeURIComponent(term)}`;
}

/** "요약 복사"로 클립보드에 넣을 글: 제목 한 줄 + 핵심 불릿 줄들. */
export function buildSummaryText(title: string, bullets: readonly string[]): string {
  return [title, ...bullets.map((bullet) => `- ${bullet}`)].join("\n");
}

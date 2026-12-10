/**
 * 뉴스 주소·번호 표시처럼 데이터가 필요 없는 순수 함수. 뉴스 데이터(index.ts → data)를 import하지 않으므로
 * 클라이언트 컴포넌트가 여기서 가져와도 주차별 뉴스 전체가 브라우저 번들에 들어가지 않는다.
 */
export const NEWS_BASE_PATH = "/news";

export function newsWeekPath(slug: string): string {
  return `${NEWS_BASE_PATH}/${slug}`;
}

export function newsItemPath(weekSlug: string, id: number): string {
  return `${newsWeekPath(weekSlug)}/${id}`;
}

export function formatIssueNumber(id: number): string {
  return String(id).padStart(2, "0");
}

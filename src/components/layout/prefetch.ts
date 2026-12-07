/**
 * 화면이 커서(App Shell이 큼) 모든 페이지에서 미리 받으면 낭비인 경로.
 * 누르려는 뜻(포인터 올림·초점)을 보일 때만 받는다. 메뉴(NavLinks)와 푸터가 함께 쓴다.
 */
export const DEFER_PREFETCH_HREFS: readonly string[] = ["/skills", "/mcp"];

export function shouldDeferPrefetch(href: string): boolean {
  return DEFER_PREFETCH_HREFS.includes(href);
}

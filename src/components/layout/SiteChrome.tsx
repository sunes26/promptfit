import type { ReactNode } from "react";

/**
 * 사이트 공통 틀(헤더·푸터·하단 탭)을 감싼다. 관리자 화면(AdminShell, `data-admin-shell`)이 있으면
 * globals.css의 `body:has([data-admin-shell]) [data-site-chrome]`가 이 틀을 숨긴다.
 *
 * 경로(usePathname)로 그릴지 말지 정하지 않는다. 비로그인으로 /admin을 열면 레이아웃이 notFound()를 던지고,
 * 응답은 미리 그려 둔 404 화면(경로가 /admin이 아닌 상태로 그린 HTML)이 된다. 그때 서버 HTML에는 헤더가 있는데
 * 클라이언트는 /admin이라 헤더를 빼서 하이드레이션 불일치(React #418)가 났다. 늘 같은 HTML을 그리고
 * 숨기는 일은 CSS에 맡기면 서버·클라이언트가 어긋나지 않고, 관리자 화면이 없는 404에서는 헤더가 그대로 보인다.
 * `contents`라 감싸는 상자가 생기지 않아 헤더의 sticky 등 배치는 그대로다.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <div data-site-chrome="" className="contents">
      {children}
    </div>
  );
}

import { NextResponse, type NextRequest } from "next/server";
import { boardPostExists } from "@/lib/board/post-exists";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { hasSupabaseSessionCookie, refreshSupabaseSession } from "@/lib/supabase/proxy-session";

/**
 * 게시판 경로(`/board`, `/board/write`, `/board/<id>`, `/board/<id>/edit`)와 관리자 경로(`/admin/**`)에서만 돈다. 정적 자산·강의·뉴스 등 다른 경로는 matcher로 제외한다.
 *
 * 1) 세션 갱신(S-04): 서버 컴포넌트는 쿠키를 쓸 수 없어 만료된 토큰을 갱신해도 저장되지 않는다.
 *    로그인 쿠키가 있는 요청에서만 토큰을 확인·갱신해 응답에 싣는다(비로그인은 비용 0).
 * 2) 404: `/board/<id>`는 요청 시점에 DB를 읽어 그려서 페이지 안의 notFound()로는 HTTP 404를 낼 수 없다
 *    (Cache Components는 셸을 먼저 200으로 보낸다: docs/app/api-reference/file-conventions/loading.md "Status codes").
 *    그래서 렌더 전에 글이 있는지만 가볍게 확인하고, 없으면 404 화면으로 다시 쓴다.
 */
export const config = { matcher: ["/board/:path*", "/admin/:path*"] };

/** 존재하지 않는 경로로 다시 써서 사이트의 404 화면을 HTTP 404로 보여 준다. */
const MISSING_PATH = "/_board-post-not-found";

/** `/board/<id>`와 수정 화면 `/board/<id>/edit`의 id. 목록(`/board`)·작성(`write`)·그 밖의 깊은 경로는 undefined. */
function postIdSegment(pathname: string): string | undefined {
  const segments = pathname.split("/").filter(Boolean);
  if (segments[0] !== "board" || segments[1] === undefined || segments[1] === "write") return undefined;
  if (segments.length === 2) return segments[1];
  return segments.length === 3 && segments[2] === "edit" ? segments[1] : undefined;
}

/**
 * 관리자 경로(`/admin`): 로그인 쿠키가 없으면 존재하지 않는 경로로 다시 써서 404로 보인다(/admin이 있다는 사실을 숨긴다).
 * 쿠키가 있으면 세션만 갱신하고 통과한다. 운영자 여부 판단은 보안 경계인 페이지·액션의 가드(requireStaff)가 한다.
 */
function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const env = readSupabaseEnv();

  if (isAdminPath(request.nextUrl.pathname)) {
    const names = request.cookies.getAll().map((c) => c.name);
    if (!hasSupabaseSessionCookie(names)) {
      return NextResponse.rewrite(new URL(MISSING_PATH, request.url));
    }
    return refreshSupabaseSession(request, () => NextResponse.next({ request }), env);
  }

  const id = postIdSegment(request.nextUrl.pathname);

  if (id !== undefined && !(await boardPostExists(id, { env }))) {
    return NextResponse.rewrite(new URL(MISSING_PATH, request.url));
  }
  return refreshSupabaseSession(request, () => NextResponse.next({ request }), env);
}

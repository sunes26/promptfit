/** 로그인 화면으로 보내는 주소. 로그인하면 지금 보던 경로로 돌아온다. */
export function loginHref(path: string | null | undefined): string {
  const target = path && path.startsWith("/") ? path : "/board";
  return `/login?next=${encodeURIComponent(target)}`;
}

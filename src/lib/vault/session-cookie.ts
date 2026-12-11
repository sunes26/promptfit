/** Supabase 세션 쿠키가 있는지(로그인 확인이 끝나기 전에 비회원으로 오해하지 않으려는 용도). 브라우저에서만 참일 수 있다. */
export function hasSessionCookie(): boolean {
  return typeof document !== "undefined" && /(?:^|;\s*)sb-[^=;]*-auth-token(?:\.\d+)?=/.test(document.cookie);
}

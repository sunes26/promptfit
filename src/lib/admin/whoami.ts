/**
 * 브라우저용 운영자 판정(메뉴 노출 전용). 실제 권한은 서버(admin 페이지·DB 정책)가 다시 확인하므로
 * 이 값은 "관리자 페이지" 링크를 보일지만 정한다. 모르면 항상 false(fail-closed).
 */
export function isStaffWhoAmI(data: unknown, userId: string): boolean {
  if (!userId || typeof data !== "object" || data === null) return false;
  const v = data as Record<string, unknown>;
  return (
    v.id === userId &&
    v.email_confirmed === true &&
    (v.role === "moderator" || v.role === "admin")
  );
}

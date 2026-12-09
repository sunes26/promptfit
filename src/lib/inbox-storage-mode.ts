/**
 * 서비스 키(SUPABASE_SERVICE_ROLE_KEY)가 없을 때 접수(문의·오류 제보·강의 요청)를 서버 메모리에 임시로 쌓아도 되는지.
 *
 * - 개발·테스트(NODE_ENV !== "production"): 허용.
 * - 운영 빌드: 기본은 거부(실패로 돌린다). 단 CI E2E가 `pnpm start`(운영 빌드)로 접수 흐름을 확인할 수 있도록
 *   E2E_INBOX_MEMORY=1 일 때만 허용한다. Vercel 배포(VERCEL 설정됨)에서는 실수로 켜져 있어도 무시한다.
 */
export function allowMemoryInbox(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.NODE_ENV !== "production") return true;
  return env.E2E_INBOX_MEMORY === "1" && !env.VERCEL;
}

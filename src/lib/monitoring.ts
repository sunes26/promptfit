/**
 * 오류 보고 창구. 화면·서버 코드는 `console`을 직접 쓰지 않고 이 함수만 부른다.
 * 오류 수집 서비스(Sentry)는 이 함수 안에 연결한다.
 */
function logDevError(message: string, detail: unknown): void {
  if (process.env.NODE_ENV !== "development") return;
  console.error(message, detail);
}

export function reportError(error: unknown, context?: Record<string, string>): void {
  const message = error instanceof Error ? error.message : String(error);
  logDevError(`[promptfit] ${message}`, { error, context });
}

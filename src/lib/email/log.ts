import "server-only";

/**
 * 발송 요약 로그(서버 로그). 개수만 남기고 받는 주소·이름·본문은 남기지 않는다.
 * dry-run 상태에서는 이 로그와 notification_deliveries의 'dry_run' 행이 "보냈다면 보냈을" 기록이다.
 */
export function logEmail(label: string, summary: object): void {
  if (process.env.NODE_ENV === "test") return;
  console.info(`[email] ${label} ${JSON.stringify(summary)}`);
}

/**
 * 알림 메일 설정. 모든 값은 서버 전용 환경변수에서 읽는다(NEXT_PUBLIC_ 금지).
 * 하나라도 빠지거나 EMAIL_SENDING_ENABLED가 "true"가 아니면 dry-run: 실제로 보내지 않고 기록만 남긴다.
 */

export type EmailMode = "send" | "dry_run";

export interface EmailEnv {
  readonly EMAIL_SENDING_ENABLED?: string;
  readonly RESEND_API_KEY?: string;
  readonly EMAIL_FROM?: string;
  readonly EMAIL_UNSUBSCRIBE_SECRET?: string;
}

export interface EmailConfig {
  readonly mode: EmailMode;
  readonly apiKey: string;
  readonly from: string;
  /** 수신 거부 링크 서명 키. 없으면 수신 거부 링크를 만들 수 없어 광고성 메일도 보내지 않는다. */
  readonly unsubscribeSecret: string;
}

const MIN_SECRET_LENGTH = 32;
const FROM_PATTERN = /^[^<>\r\n]{0,60}<[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+>$|^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export function readEmailConfig(env: EmailEnv): EmailConfig {
  const apiKey = (env.RESEND_API_KEY ?? "").trim();
  const from = (env.EMAIL_FROM ?? "").trim();
  const unsubscribeSecret = (env.EMAIL_UNSUBSCRIBE_SECRET ?? "").trim();
  const ready =
    env.EMAIL_SENDING_ENABLED === "true" &&
    apiKey.startsWith("re_") &&
    FROM_PATTERN.test(from) &&
    unsubscribeSecret.length >= MIN_SECRET_LENGTH;
  return { mode: ready ? "send" : "dry_run", apiKey, from, unsubscribeSecret };
}

/** 실행 중인 서버의 설정. 테스트는 readEmailConfig에 값을 직접 넣는다. */
export function currentEmailConfig(): EmailConfig {
  return readEmailConfig({
    EMAIL_SENDING_ENABLED: process.env.EMAIL_SENDING_ENABLED,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    EMAIL_UNSUBSCRIBE_SECRET: process.env.EMAIL_UNSUBSCRIBE_SECRET,
  });
}

/** 소셜 가입 동의를 /auth/callback 까지 들고 가는 쿠키. 동의 값은 주소에 싣지 않는다. */
export const CONSENT_COOKIE = "pf_signup_consent";
export const CONSENT_COOKIE_PATH = "/auth/callback";
export const CONSENT_COOKIE_MAX_AGE = 600;

export interface ConsentCookie {
  readonly v: 1;
  readonly marketing: boolean;
  readonly at: number;
}

export function serializeConsentCookie(marketing: boolean, now: number = Date.now()): string {
  const value: ConsentCookie = { v: 1, marketing, at: now };
  return JSON.stringify(value);
}

/** 읽을 수 없거나 형식·시간이 맞지 않으면 null(동의 화면으로 보낸다). */
export function parseConsentCookie(raw: string | undefined | null, now: number = Date.now()): ConsentCookie | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== "object" || data === null) return null;
    const { v, marketing, at } = data as Record<string, unknown>;
    if (v !== 1 || typeof marketing !== "boolean" || typeof at !== "number") return null;
    if (now - at > CONSENT_COOKIE_MAX_AGE * 1000 || at - now > 60_000) return null;
    return { v: 1, marketing, at };
  } catch {
    return null;
  }
}

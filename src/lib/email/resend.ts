import "server-only";

/**
 * Resend REST API를 fetch로 직접 부른다(SDK 패키지를 넣지 않는다).
 * 응답·오류에는 받는 주소를 담지 않고, 오류 코드만 돌려준다.
 */

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const BATCH_ENDPOINT = "https://api.resend.com/emails/batch";
export const RESEND_BATCH_LIMIT = 100;
const TIMEOUT_MS = 15_000;

export interface OutgoingEmail {
  readonly to: string;
  readonly subject: string;
  readonly html: string;
  readonly text: string;
  readonly headers?: Readonly<Record<string, string>>;
}

export type SendResult =
  | { readonly ok: true; readonly id: string }
  | { readonly ok: false; readonly code: string };

export type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

function payload(from: string, mail: OutgoingEmail): Record<string, unknown> {
  return {
    from,
    to: [mail.to],
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    ...(mail.headers ? { headers: mail.headers } : {}),
  };
}

async function post(
  fetcher: FetchLike,
  url: string,
  apiKey: string,
  body: unknown,
  idempotencyKey: string,
): Promise<{ readonly status: number; readonly json: unknown }> {
  const response = await fetcher(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      // Resend가 같은 키의 요청을 24시간 동안 한 번만 처리한다(재시도 중복 방지).
      "Idempotency-Key": idempotencyKey.slice(0, 256),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const json: unknown = await response.json().catch(() => null);
  return { status: response.status, json };
}

function errorCode(status: number, json: unknown): string {
  const name = typeof json === "object" && json !== null ? (json as { name?: unknown }).name : undefined;
  return typeof name === "string" && /^[a-z_]{1,60}$/.test(name) ? name : `http_${status}`;
}

export async function sendOne(
  config: { readonly apiKey: string; readonly from: string },
  mail: OutgoingEmail,
  idempotencyKey: string,
  fetcher: FetchLike = fetch,
): Promise<SendResult> {
  try {
    const { status, json } = await post(fetcher, RESEND_ENDPOINT, config.apiKey, payload(config.from, mail), idempotencyKey);
    const id = typeof json === "object" && json !== null ? (json as { id?: unknown }).id : undefined;
    if (status >= 200 && status < 300 && typeof id === "string") return { ok: true, id };
    return { ok: false, code: errorCode(status, json) };
  } catch (error) {
    return { ok: false, code: error instanceof Error && error.name === "TimeoutError" ? "timeout" : "network" };
  }
}

/** 최대 100통을 한 번에. 결과는 입력 순서대로. 실패하면 모두 같은 코드로 실패 처리한다. */
export async function sendBatch(
  config: { readonly apiKey: string; readonly from: string },
  mails: readonly OutgoingEmail[],
  idempotencyKey: string,
  fetcher: FetchLike = fetch,
): Promise<readonly SendResult[]> {
  if (mails.length === 0) return [];
  if (mails.length > RESEND_BATCH_LIMIT) throw new Error("batch too large");
  try {
    const body = mails.map((mail) => payload(config.from, mail));
    const { status, json } = await post(fetcher, BATCH_ENDPOINT, config.apiKey, body, idempotencyKey);
    const data = typeof json === "object" && json !== null ? (json as { data?: unknown }).data : undefined;
    if (status >= 200 && status < 300 && Array.isArray(data) && data.length === mails.length) {
      return data.map((row): SendResult => {
        const id = typeof row === "object" && row !== null ? (row as { id?: unknown }).id : undefined;
        return typeof id === "string" ? { ok: true, id } : { ok: false, code: "missing_id" };
      });
    }
    const code = errorCode(status, json);
    return mails.map((): SendResult => ({ ok: false, code }));
  } catch (error) {
    const code = error instanceof Error && error.name === "TimeoutError" ? "timeout" : "network";
    return mails.map((): SendResult => ({ ok: false, code }));
  }
}

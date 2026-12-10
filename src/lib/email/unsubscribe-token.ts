import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * 수신 거부 링크 서명. 로그인 없이 한 번에 끌 수 있게 하되, 남의 알림은 끌 수 없게 한다.
 * 서명 = HMAC-SHA256(secret, "unsubscribe:v1:{id}:{kind}")의 base64url 앞 32자.
 * id는 회원 id(news·content·comment) 또는 비회원 구독자 id(newsletter, 0035). kind가 달라 서로 섞이지 않는다.
 */

export const UNSUBSCRIBE_KINDS = ["news", "content", "comment", "newsletter"] as const;
export type UnsubscribeKind = (typeof UNSUBSCRIBE_KINDS)[number];

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SIGNATURE_LENGTH = 32;

export function isUnsubscribeKind(value: unknown): value is UnsubscribeKind {
  return typeof value === "string" && (UNSUBSCRIBE_KINDS as readonly string[]).includes(value);
}

export function signUnsubscribe(secret: string, userId: string, kind: UnsubscribeKind): string {
  if (!secret) throw new Error("unsubscribe secret is missing");
  return createHmac("sha256", secret)
    .update(`unsubscribe:v1:${userId.toLowerCase()}:${kind}`)
    .digest("base64url")
    .slice(0, SIGNATURE_LENGTH);
}

export interface UnsubscribeRequest {
  readonly userId: string;
  readonly kind: UnsubscribeKind;
}

/** 형식이 틀리거나 서명이 맞지 않으면 null. */
export function verifyUnsubscribe(
  secret: string,
  input: { readonly u?: unknown; readonly k?: unknown; readonly s?: unknown },
): UnsubscribeRequest | null {
  const { u, k, s } = input;
  if (!secret || typeof u !== "string" || !UUID_PATTERN.test(u)) return null;
  if (!isUnsubscribeKind(k) || typeof s !== "string" || s.length !== SIGNATURE_LENGTH) return null;
  const expected = Buffer.from(signUnsubscribe(secret, u, k));
  const given = Buffer.from(s);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return { userId: u.toLowerCase(), kind: k };
}

/** 메일에 넣는 링크(페이지)와 RFC 8058 원클릭 주소(API). 같은 서명을 쓴다. */
export function unsubscribeUrls(
  siteUrl: string,
  secret: string,
  userId: string,
  kind: UnsubscribeKind,
): { readonly page: string; readonly oneClick: string } {
  const params = new URLSearchParams({ u: userId, k: kind, s: signUnsubscribe(secret, userId, kind) });
  return {
    page: `${siteUrl}/unsubscribe?${params.toString()}`,
    oneClick: `${siteUrl}/api/unsubscribe?${params.toString()}`,
  };
}

import "server-only";

import { createHash, randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * 비회원 뉴스 브리핑 구독자(0035 newsletter_subscribers). 이메일만 받는다.
 * 더블 옵트인: 신청하면 pending + 확인 토큰(해시만 저장), 확인 메일 링크를 누르면 confirmed.
 * 확인 링크는 CONFIRM_TTL_DAYS 동안만 유효하고, 그 뒤 미확인 행은 DB 크론이 지운다.
 */

const TABLE = "newsletter_subscribers";
const PAGE = 500;
const DAY_MS = 24 * 60 * 60 * 1000;
export const CONFIRM_TTL_DAYS = 7;
const MAX_EMAIL_LENGTH = 254;
/** 단순하지만 엄격한 형식 검사. 국제화 도메인(IDN)은 퓨니코드로 들어온다고 본다. */
const EMAIL_PATTERN = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/** 앞뒤 공백을 빼고 소문자로. 형식이 틀리면 null. */
export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  if (email.length < 3 || email.length > MAX_EMAIL_LENGTH) return null;
  return EMAIL_PATTERN.test(email) ? email : null;
}

const GMAIL_DOMAINS: ReadonlySet<string> = new Set(["gmail.com", "googlemail.com"]);

/**
 * 요청 제한용 우편함 키. 저장하는 주소는 바꾸지 않고, 같은 우편함으로 가는 변형만 한 키로 묶는다.
 *  - 로컬 부분의 +태그를 뗀다(a+1@x → a@x).
 *  - Gmail은 점을 무시하고 googlemail.com을 gmail.com으로 본다.
 * 입력은 normalizeEmail을 거친 값이어야 한다.
 */
export function mailboxKey(email: string): string {
  const at = email.lastIndexOf("@");
  const domain = email.slice(at + 1);
  const local = email.slice(0, at).split("+")[0] ?? "";
  if (GMAIL_DOMAINS.has(domain)) return `${local.replaceAll(".", "")}@gmail.com`;
  return `${local}@${domain}`;
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** 32바이트 난수 → base64url 43자. 원문은 메일 링크에만 싣고, DB에는 해시만 둔다. */
export function newConfirmToken(): { readonly token: string; readonly hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function isConfirmTokenShape(value: unknown): value is string {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
}

export type SubscribeOutcome =
  /** 확인 메일을 보내야 한다(새 신청이거나, 확인 전에 다시 신청). */
  | { readonly action: "confirm"; readonly subscriberId: string; readonly token: string }
  /** 이미 구독 중. 아무것도 보내지 않는다(응답은 같게 해서 구독 여부를 드러내지 않는다). */
  | { readonly action: "already" };

interface SubscriberRow {
  readonly id: string;
  readonly status: "pending" | "confirmed";
}

async function findByEmail(db: SupabaseClient, email: string): Promise<SubscriberRow | null> {
  const { data, error } = await db.from(TABLE).select("id, status").eq("email", email).maybeSingle();
  if (error) throw new Error(`subscriber lookup failed: ${error.code ?? "unknown"}`);
  return (data as SubscriberRow | null) ?? null;
}

async function refreshToken(db: SupabaseClient, id: string, now: Date): Promise<SubscribeOutcome> {
  const { token, hash } = newConfirmToken();
  const at = now.toISOString();
  const { data, error } = await db
    .from(TABLE)
    .update({ confirm_token_hash: hash, confirm_sent_at: at, updated_at: at })
    .eq("id", id)
    .eq("status", "pending")
    .select("id");
  if (error) throw new Error(`subscriber refresh failed: ${error.code ?? "unknown"}`);
  // 조회와 갱신 사이에 확인이 끝났으면 바뀐 행이 없다: 이미 구독 중으로 본다(죽은 링크를 보내지 않는다).
  if (!Array.isArray(data) || data.length === 0) return { action: "already" };
  return { action: "confirm", subscriberId: id, token };
}

/** 구독 신청. 이메일은 normalizeEmail을 거친 값이어야 한다. */
export async function requestSubscription(db: SupabaseClient, email: string, now: Date = new Date()): Promise<SubscribeOutcome> {
  const existing = await findByEmail(db, email);
  if (existing?.status === "confirmed") return { action: "already" };
  if (existing) return refreshToken(db, existing.id, now);

  const { token, hash } = newConfirmToken();
  const at = now.toISOString();
  const { data, error } = await db
    .from(TABLE)
    .insert({ email, status: "pending", confirm_token_hash: hash, confirm_sent_at: at, created_at: at, updated_at: at })
    .select("id")
    .maybeSingle();
  if (error?.code === "23505") {
    // 같은 주소로 동시에 두 번 신청: 먼저 들어간 행을 다시 읽어 같은 규칙으로 처리한다.
    const raced = await findByEmail(db, email);
    if (!raced) throw new Error("subscriber race lookup failed");
    return raced.status === "confirmed" ? { action: "already" } : refreshToken(db, raced.id, now);
  }
  if (error || !data) throw new Error(`subscriber insert failed: ${error?.code ?? "no_row"}`);
  return { action: "confirm", subscriberId: (data as { id: string }).id, token };
}

export type ConfirmOutcome =
  | { readonly status: "confirmed"; readonly id: string; readonly email: string }
  | { readonly status: "invalid" };

const INVALID: ConfirmOutcome = { status: "invalid" };

/**
 * 확인 링크 처리. 토큰 해시가 맞고 기한 안이면 confirmed로 바꾸고 토큰을 지운다.
 * 이미 확인한 링크를 다시 누르면 토큰이 없어 invalid(화면에서 "이미 확인했거나 만료"로 안내).
 */
export async function confirmSubscription(db: SupabaseClient, token: string, now: Date = new Date()): Promise<ConfirmOutcome> {
  if (!isConfirmTokenShape(token)) return INVALID;
  const notBefore = new Date(now.getTime() - CONFIRM_TTL_DAYS * DAY_MS).toISOString();
  const at = now.toISOString();
  const { data, error } = await db
    .from(TABLE)
    .update({ status: "confirmed", confirmed_at: at, confirm_token_hash: null, updated_at: at })
    .eq("confirm_token_hash", hashToken(token))
    .eq("status", "pending")
    .gte("confirm_sent_at", notBefore)
    .select("id, email");
  if (error) throw new Error(`subscriber confirm failed: ${error.code ?? "unknown"}`);
  const row = Array.isArray(data) ? (data[0] as { id: string; email: string } | undefined) : undefined;
  return row ? { status: "confirmed", id: row.id, email: row.email } : INVALID;
}

export interface ConfirmedSubscriber {
  readonly id: string;
  readonly email: string;
}

/** 확인을 마친 구독자 전부(뉴스 브리핑 발송용). */
export async function confirmedSubscribers(db: SupabaseClient): Promise<readonly ConfirmedSubscriber[]> {
  const rows: ConfirmedSubscriber[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from(TABLE)
      .select("id, email")
      .eq("status", "confirmed")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`subscribers query failed: ${error.code ?? "unknown"}`);
    const page = (data ?? []) as ConfirmedSubscriber[];
    rows.push(...page);
    if (page.length < PAGE) break;
  }
  return rows;
}

export interface ConfirmedSubscriberWithDate extends ConfirmedSubscriber {
  /** 구독을 확인한(수신 동의한) 시각. 2년 주기 확인의 기준. */
  readonly confirmedAt: string;
}

/** 확인을 마친 구독자와 동의 시각(2년 주기 확인 안내용). */
export async function confirmedSubscribersWithDate(db: SupabaseClient): Promise<readonly ConfirmedSubscriberWithDate[]> {
  const rows: ConfirmedSubscriberWithDate[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from(TABLE)
      .select("id, email, confirmed_at")
      .eq("status", "confirmed")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`subscribers query failed: ${error.code ?? "unknown"}`);
    const page = (data ?? []) as { id: string; email: string; confirmed_at: string | null }[];
    for (const r of page) if (r.confirmed_at) rows.push({ id: r.id, email: r.email, confirmedAt: r.confirmed_at });
    if (page.length < PAGE) break;
  }
  return rows;
}

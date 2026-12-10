import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { createEmailContext } from "@/lib/email/server";
import { currentNewsletterEnv, isNewsletterSignupOpen, sendConfirmEmail } from "@/lib/email/newsletter";
import { mailboxKey, normalizeEmail, requestSubscription } from "@/lib/email/subscribers";
import { reportError } from "@/lib/monitoring";
import { rateLimit } from "@/lib/rate-limit";

/**
 * 비회원 뉴스 브리핑 구독 신청(더블 옵트인 1단계). 본문 JSON { email, website }.
 *  - website: 화면에 보이지 않는 칸(허니팟). 채워져 있으면 성공처럼 답하고 버린다.
 *  - 새 신청·확인 전 재신청이면 확인 메일을 보낸다. 이미 구독 중이면 보내지 않는다.
 *  - 응답은 어느 경우든 같다(그 주소가 구독 중인지 드러내지 않는다).
 * 요청 제한(모두 공유 저장소에서 세고, 저장소를 못 쓰면 막는다 = failClosed):
 *  - 같은 IP 10분 5번
 *  - 같은 우편함 하루 3번(+태그·Gmail 점 변형을 한 키로 묶고, 원문 대신 해시)
 *  - 사이트 전체 1시간 확인 메일 GLOBAL_HOURLY번(여러 IP로 남의 주소로 메일을 몰아 보내는 것 차단)
 */

const MAX_BODY_CHARS = 1000;
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const HOUR_MS = 60 * MINUTE_MS;
const GLOBAL_HOURLY = 60;
const NO_STORE = { "Cache-Control": "no-store" } as const;

const MSG = {
  invalid: "이메일 주소를 확인해 주세요.",
  closed: "지금은 구독 신청을 받지 않아요.",
  rateLimited: "요청이 너무 많아요. 잠시 뒤에 다시 시도해 주세요.",
  server: "지금은 신청을 받지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
} as const;

function fail(status: number, message: string, headers: Record<string, string> = {}): NextResponse {
  return NextResponse.json({ success: false, error: { message } }, { status, headers: { ...NO_STORE, ...headers } });
}

function accepted(): NextResponse {
  return NextResponse.json({ success: true }, { status: 202, headers: NO_STORE });
}

function hashKey(value: string): string {
  const salt = process.env.RATE_LIMIT_SALT ?? "promptfit";
  return createHash("sha256").update(`${salt}:${value}`).digest("hex").slice(0, 32);
}

function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

async function readJson(request: Request): Promise<Record<string, unknown> | undefined> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_CHARS * 4) return undefined;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_CHARS) return undefined;
    const body: unknown = JSON.parse(raw);
    return typeof body === "object" && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const ctx = createEmailContext();
  if (!ctx || !isNewsletterSignupOpen(ctx.config, currentNewsletterEnv())) return fail(503, MSG.closed);

  const ipLimit = await rateLimit(`newsletter:ip:${hashKey(clientIp(request))}`, {
    limit: 5,
    windowMs: 10 * MINUTE_MS,
    failClosed: true,
  });
  if (!ipLimit.ok) return fail(429, MSG.rateLimited, { "Retry-After": String(ipLimit.retryAfter) });

  const body = await readJson(request);
  if (!body) return fail(400, MSG.invalid);
  if (typeof body.website === "string" && body.website.trim() !== "") return accepted();

  const email = normalizeEmail(body.email);
  if (!email) return fail(400, MSG.invalid);

  const emailLimit = await rateLimit(`newsletter:email:${hashKey(mailboxKey(email))}`, {
    limit: 3,
    windowMs: DAY_MS,
    failClosed: true,
  });
  if (!emailLimit.ok) return fail(429, MSG.rateLimited, { "Retry-After": String(emailLimit.retryAfter) });

  const globalLimit = await rateLimit("newsletter:global", { limit: GLOBAL_HOURLY, windowMs: HOUR_MS, failClosed: true });
  if (!globalLimit.ok) return fail(429, MSG.rateLimited, { "Retry-After": String(globalLimit.retryAfter) });

  try {
    const outcome = await requestSubscription(ctx.db, email);
    if (outcome.action === "confirm") {
      await sendConfirmEmail(ctx, { subscriberId: outcome.subscriberId, email, token: outcome.token });
    }
  } catch (error) {
    reportError(error, { route: "newsletter/subscribe" });
    return fail(500, MSG.server);
  }
  return accepted();
}

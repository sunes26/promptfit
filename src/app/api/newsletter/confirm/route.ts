import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { sendSubscriberConsentNotice } from "@/lib/email/consent-notices";
import { createEmailContext } from "@/lib/email/server";
import { confirmSubscription } from "@/lib/email/subscribers";
import { reportError } from "@/lib/monitoring";
import { rateLimit } from "@/lib/rate-limit";

/**
 * 구독 확인(더블 옵트인 2단계). /newsletter/confirm 페이지의 버튼이 POST JSON { t } 로 부른다.
 * GET으로는 확인하지 않는다(메일 보안 검사기가 링크를 미리 열어도 구독이 확정되지 않게).
 */

const MAX_BODY_CHARS = 500;
const MINUTE_MS = 60 * 1000;
const NO_STORE = { "Cache-Control": "no-store" } as const;

function fail(status: number, error: string): NextResponse {
  return NextResponse.json({ success: false, error }, { status, headers: NO_STORE });
}

function clientKey(request: Request): string {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  const salt = process.env.RATE_LIMIT_SALT ?? "promptfit";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

async function readToken(request: Request): Promise<unknown> {
  const raw = (await request.text().catch(() => "")).slice(0, MAX_BODY_CHARS + 1);
  if (raw.length > MAX_BODY_CHARS) return undefined;
  try {
    const body: unknown = JSON.parse(raw);
    return typeof body === "object" && body !== null ? (body as Record<string, unknown>).t : undefined;
  } catch {
    return undefined;
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const limit = await rateLimit(`newsletter-confirm:${clientKey(request)}`, { limit: 20, windowMs: MINUTE_MS });
  if (!limit.ok) return fail(429, "rate_limited");

  const token = await readToken(request);
  if (typeof token !== "string") return fail(400, "invalid_link");

  const ctx = createEmailContext();
  if (!ctx) return fail(503, "not_configured");
  const now = new Date();
  let confirmed: { readonly id: string; readonly email: string };
  try {
    const outcome = await confirmSubscription(ctx.db, token, now);
    if (outcome.status === "invalid") return fail(400, "invalid_link");
    confirmed = outcome;
  } catch (error) {
    reportError(error, { route: "newsletter/confirm" });
    return fail(500, "failed");
  }
  // 구독은 이미 확정됐다. 처리 결과 통지가 실패해도 확인 자체는 성공으로 답한다.
  try {
    await sendSubscriberConsentNotice(ctx, {
      subscriberId: confirmed.id,
      email: confirmed.email,
      action: "opt_in",
      source: "confirm",
      now,
    });
  } catch (error) {
    reportError(error, { route: "newsletter/confirm/notice" });
  }
  return NextResponse.json({ success: true }, { headers: NO_STORE });
}

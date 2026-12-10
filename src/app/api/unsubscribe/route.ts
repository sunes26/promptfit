import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { currentEmailConfig } from "@/lib/email/config";
import { sendSubscriberConsentNotice } from "@/lib/email/consent-notices";
import { createEmailContext } from "@/lib/email/server";
import { applyUnsubscribe } from "@/lib/email/unsubscribe";
import { verifyUnsubscribe } from "@/lib/email/unsubscribe-token";
import { reportError } from "@/lib/monitoring";
import { rateLimit } from "@/lib/rate-limit";

/**
 * 수신 거부. 두 곳에서 부른다.
 *  1) 메일 앱의 원클릭 버튼(RFC 8058): POST ?u&k&s, 본문 "List-Unsubscribe=One-Click"
 *  2) /unsubscribe 페이지의 버튼: POST JSON { u, k, s }
 * GET으로는 끄지 않는다(메일 보안 검사기가 링크를 미리 열어도 해제되지 않게).
 */

const MAX_BODY_CHARS = 1000;
const MINUTE_MS = 60 * 1000;

function fail(status: number, error: string): NextResponse {
  return NextResponse.json({ success: false, error }, { status, headers: { "Cache-Control": "no-store" } });
}

function clientKey(request: Request): string {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  const salt = process.env.RATE_LIMIT_SALT ?? "promptfit";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

async function readParams(request: Request): Promise<{ u?: unknown; k?: unknown; s?: unknown }> {
  const query = new URL(request.url).searchParams;
  const fromQuery = { u: query.get("u") ?? undefined, k: query.get("k") ?? undefined, s: query.get("s") ?? undefined };
  if (fromQuery.u && fromQuery.k && fromQuery.s) return fromQuery;
  const raw = (await request.text().catch(() => "")).slice(0, MAX_BODY_CHARS + 1);
  if (raw.length > MAX_BODY_CHARS) return {};
  try {
    const body: unknown = JSON.parse(raw);
    if (typeof body === "object" && body !== null) {
      const { u, k, s } = body as Record<string, unknown>;
      return { u, k, s };
    }
  } catch {
    // 원클릭 요청은 form 본문이고 값은 주소에 있다.
  }
  return {};
}

export async function POST(request: Request): Promise<NextResponse> {
  const limit = await rateLimit(`unsubscribe:${clientKey(request)}`, { limit: 20, windowMs: MINUTE_MS });
  if (!limit.ok) return fail(429, "rate_limited");

  const { unsubscribeSecret } = currentEmailConfig();
  if (!unsubscribeSecret) return fail(503, "not_configured");
  const verified = verifyUnsubscribe(unsubscribeSecret, await readParams(request));
  if (!verified) return fail(400, "invalid_link");

  const ctx = createEmailContext();
  if (!ctx) return fail(503, "not_configured");
  try {
    // 비회원은 구독 행을 지우기 전에 수신 거부 처리 결과를 알린다. 알림이 실패해도 수신 거부는 그대로 진행한다.
    await applyUnsubscribe(ctx.db, verified, async (subscriber) => {
      try {
        await sendSubscriberConsentNotice(ctx, {
          subscriberId: subscriber.id,
          email: subscriber.email,
          action: "opt_out",
          source: "unsubscribe",
          now: new Date(),
        });
      } catch (error) {
        reportError(error, { route: "unsubscribe/notice" });
      }
    });
  } catch (error) {
    reportError(error, { route: "unsubscribe" });
    return fail(500, "failed");
  }
  return NextResponse.json({ success: true, data: { kind: verified.kind } }, { headers: { "Cache-Control": "no-store" } });
}

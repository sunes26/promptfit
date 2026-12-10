import { NextResponse } from "next/server";
import { runConsentReconfirm } from "@/lib/email/consent-reconfirm";
import { runConsentNotices } from "@/lib/email/consent-notices";
import { createEmailContext, isAuthorizedCron } from "@/lib/email/server";
import { reportError } from "@/lib/monitoring";

export const maxDuration = 60;

/** 매일 01:00 UTC(10:00 KST)에 Vercel Cron이 부른다(vercel.json): 동의 처리 결과 통지 → 2년 주기 확인 안내. */
export async function GET(request: Request): Promise<NextResponse> {
  if (!isAuthorizedCron(request)) return NextResponse.json({ success: false }, { status: 401 });
  const ctx = createEmailContext();
  if (!ctx) return NextResponse.json({ success: false, error: "not_configured" }, { status: 503 });
  try {
    const notices = await runConsentNotices(ctx);
    const reconfirm = await runConsentReconfirm(ctx);
    return NextResponse.json({ success: true, data: { notices, reconfirm } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    reportError(error, { route: "cron/consent-notices" });
    return NextResponse.json({ success: false, error: "failed" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { CONTENT_ANNOUNCEMENTS } from "@/lib/email/announcements";
import { runContentDigest } from "@/lib/email/digests";
import { createEmailContext, isAuthorizedCron } from "@/lib/email/server";
import { reportError } from "@/lib/monitoring";

export const maxDuration = 60;

/** 매주 월요일 01:00 UTC(10:00 KST)에 Vercel Cron이 부른다(vercel.json). */
export async function GET(request: Request): Promise<NextResponse> {
  if (!isAuthorizedCron(request)) return NextResponse.json({ success: false }, { status: 401 });
  const ctx = createEmailContext();
  if (!ctx) return NextResponse.json({ success: false, error: "not_configured" }, { status: 503 });
  try {
    const result = await runContentDigest(ctx, CONTENT_ANNOUNCEMENTS);
    return NextResponse.json({ success: true, data: result }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    reportError(error, { route: "cron/content-digest" });
    return NextResponse.json({ success: false, error: "failed" }, { status: 500 });
  }
}

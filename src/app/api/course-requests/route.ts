import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { reportError } from "@/lib/monitoring";
import {
  COURSE_REQUEST_MESSAGES as MSG,
  courseRequestSchema,
  saveCourseRequest,
} from "@/lib/course-request";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const MAX_BODY_CHARS = 5000;

function fail(status: number, message: string, headers?: Record<string, string>): NextResponse {
  return NextResponse.json({ success: false, error: { message } }, { status, headers });
}

/** IP 원문은 저장하지 않는다. 제한 키로만 쓰는 해시를 만든다. */
function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip") || "unknown";
  const salt = process.env.RATE_LIMIT_SALT ?? "promptfit";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

async function readJson(request: Request): Promise<unknown> {
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_CHARS) return undefined;
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

function isHoneypotFilled(body: unknown): boolean {
  if (typeof body !== "object" || body === null) return false;
  const website = (body as Record<string, unknown>).website;
  return typeof website === "string" && website.trim() !== "";
}

export async function POST(request: Request): Promise<NextResponse> {
  const body = await readJson(request);
  if (body === undefined) return fail(400, MSG.invalid);

  // 봇이 채운 숨은 칸: 성공한 것처럼 답하고 버린다.
  if (isHoneypotFilled(body)) return NextResponse.json({ success: true }, { status: 202 });

  const parsed = courseRequestSchema.safeParse(body);
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? MSG.invalid);

  const key = clientKey(request);
  const hourly = await rateLimit(`course-request:h:${key}`, { limit: 3, windowMs: HOUR_MS });
  const daily = hourly.ok
    ? await rateLimit(`course-request:d:${key}`, { limit: 5, windowMs: DAY_MS })
    : hourly;
  if (!daily.ok) {
    return fail(429, MSG.rateLimited, { "Retry-After": String(daily.retryAfter) });
  }

  try {
    const { text, tools, source } = parsed.data;
    await saveCourseRequest({ text, tools, source });
  } catch (error) {
    reportError(error, { route: "course-requests" });
    return fail(500, MSG.server);
  }
  return NextResponse.json({ success: true }, { status: 202 });
}

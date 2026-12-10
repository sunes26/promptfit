import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import {
  BOARD_IMAGE_MAX_BYTES,
  BOARD_IMAGE_MESSAGES as MESSAGES,
  BOARD_IMAGE_MIME,
  boardImageUrl,
  detectImageExt,
} from "@/lib/board/image-format";
import { reencodeBoardImage } from "@/lib/board/image-process";
import { reportError } from "@/lib/monitoring";
import { rateLimit } from "@/lib/rate-limit";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const maxDuration = 30;

const BUCKET = "board-images";
const SHORT_LIMIT = { limit: 20, windowMs: 10 * 60_000 } as const;
const DAY_LIMIT = { limit: 60, windowMs: 24 * 60 * 60_000 } as const;
/** 파일 말고 multipart 머리글·다른 칸이 차지할 수 있는 여유. 이보다 큰 본문은 읽지 않고 돌려보낸다. */
const MULTIPART_SLACK = 64 * 1024;

function respond(status: number, error: string, headers?: Record<string, string>): NextResponse {
  return NextResponse.json({ success: false, error }, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/** 다른 사이트가 방문자의 로그인 상태로 사진을 올리지 못하게, 같은 출처에서 온 요청만 받는다. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

/** 사진 올리기. 형식은 앞쪽 바이트로 판별하고, 다시 인코딩해(EXIF·GPS 제거) 비공개 버킷에 저장한다. */
export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!isSameOrigin(request)) return respond(403, MESSAGES.origin);
  if (!readSupabaseEnv()) return respond(503, MESSAGES.unavailable);

  let supabase: SupabaseClient;
  let userId: string;
  try {
    supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return respond(401, MESSAGES.login);
    userId = data.user.id;
  } catch (error) {
    reportError(error, { route: "board-images", step: "auth" });
    return respond(500, MESSAGES.failed);
  }

  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > BOARD_IMAGE_MAX_BYTES + MULTIPART_SLACK) return respond(413, MESSAGES.tooBig);

  for (const [name, opts] of [
    [`board-image-10m:${userId}`, SHORT_LIMIT],
    [`board-image-1d:${userId}`, DAY_LIMIT],
  ] as const) {
    const limited = await rateLimit(name, opts);
    if (!limited.ok) return respond(429, MESSAGES.limited, { "Retry-After": String(limited.retryAfter) });
  }

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return respond(400, MESSAGES.noFile);
  }
  if (typeof file === "string" || file === null) return respond(400, MESSAGES.noFile);
  if (file.size > BOARD_IMAGE_MAX_BYTES) return respond(413, MESSAGES.tooBig);

  const input = Buffer.from(await file.arrayBuffer());
  const ext = detectImageExt(input);
  if (!ext) return respond(415, MESSAGES.badType);

  let output: Buffer;
  try {
    output = await reencodeBoardImage(input, ext);
  } catch (error) {
    // 깨진 파일·너무 큰 해상도 등. 사용자 파일 문제이므로 415로 알린다.
    reportError(error, { route: "board-images", step: "reencode" });
    return respond(415, MESSAGES.unreadable);
  }
  if (output.length > BOARD_IMAGE_MAX_BYTES) return respond(413, MESSAGES.tooBig);

  const id = crypto.randomUUID();
  try {
    // 먼저 기록 행을 만든다(RLS가 메일 인증·글쓰기 제한·스위치·미첨부 30장 한도를 확인). 이 행이 있어야 파일을 올릴 수 있다.
    const { error: insertError } = await supabase.from("board_images").insert({ id, owner_id: userId, ext, bytes: output.length });
    if (insertError) {
      if (insertError.code === "42501") return respond(403, MESSAGES.forbidden);
      reportError(insertError, { route: "board-images", step: "insert" });
      return respond(500, MESSAGES.failed);
    }
    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(`${userId}/${id}.${ext}`, output, { contentType: BOARD_IMAGE_MIME[ext], upsert: false });
    if (uploadError) {
      // 파일 없는 기록 행은 글에 붙지 않으므로 정리 작업(cron)이 24시간 뒤에 치운다.
      reportError(uploadError, { route: "board-images", step: "upload" });
      return respond(500, MESSAGES.failed);
    }
  } catch (error) {
    reportError(error, { route: "board-images", step: "store" });
    return respond(500, MESSAGES.failed);
  }

  return NextResponse.json({ success: true, data: { url: boardImageUrl(id, ext) } }, { headers: { "Cache-Control": "no-store" } });
}

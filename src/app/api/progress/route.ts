import type { SupabaseClient } from "@supabase/supabase-js";
import { reportError } from "@/lib/monitoring";
import { MAX_BODY_BYTES, capState, parsePutBody, parseStoredState } from "@/lib/progress/server-schema";
import { decideWrite, type StoredProgress } from "@/lib/progress/sync-rules";
import { PROGRESS_MESSAGES, type ProgressApiResponse, type ProgressSnapshot } from "@/lib/progress/sync-shared";
import type { ProgressState } from "@/lib/progress/types";
import { rateLimit } from "@/lib/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/*
 * 회원 학습 기록 읽기(GET)·저장(PUT). 본인 확인은 세션으로만 하고, 행 접근은 RLS(0034)가 다시 막는다.
 * 저장 충돌 규칙은 src/lib/progress/sync-rules.ts.
 */

const TEN_MIN_MS = 10 * 60 * 1000;
const READ_LIMIT = { limit: 60, windowMs: TEN_MIN_MS } as const;
const WRITE_LIMIT = { limit: 120, windowMs: TEN_MIN_MS } as const;
/** 다른 기기와 동시에 저장해 버전 비교에 진 경우 다시 읽어 합치는 횟수. */
const MAX_ATTEMPTS = 3;
const TABLE = "learning_progress";

class WriteRaceError extends Error {}

function json(body: ProgressApiResponse, status: number, headers?: Record<string, string>): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function fail(status: number, message: string, headers?: Record<string, string>): Response {
  return json({ success: false, error: { message } }, status, headers);
}

function ok(data: ProgressSnapshot): Response {
  return json({ success: true, data }, 200);
}

/** 다른 사이트가 로그인한 사용자 대신 저장하지 못하게 같은 출처 요청만 받는다. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

type Session = { supabase: SupabaseClient; userId: string };

async function readSession(route: string): Promise<Session | Response> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return fail(401, PROGRESS_MESSAGES.unauthorized);
    return { supabase, userId: data.user.id };
  } catch (error) {
    reportError(error, { route, step: "session" });
    return fail(500, PROGRESS_MESSAGES.server);
  }
}

const EMPTY_STATE: ProgressState = { version: 1, lessons: {}, lastPosition: {}, badges: {}, waitlist: [], bookmarks: [] };

/** 저장된 행. corrupt면 형식이 맞지 않아 읽을 수 없는 값이다(빈 기록으로 보고 합친다). */
type StoredRow = StoredProgress & { corrupt: boolean };

async function readStored(supabase: SupabaseClient, userId: string): Promise<StoredRow | null> {
  const { data, error } = await supabase
    .from(TABLE)
    .select("data, revision")
    .eq("user_id", userId)
    .maybeSingle<{ data: unknown; revision: number }>();
  if (error) throw error;
  if (!data) return null;
  const state = parseStoredState(data.data);
  if (state === null) reportError(new Error("learning_progress: unreadable stored data"), { route: "progress", step: "parse" });
  return { state: state ?? EMPTY_STATE, revision: data.revision, corrupt: state === null };
}

/** 저장. 행이 없으면 넣고, 있으면 읽었던 버전일 때만 바꾼다. 그 사이 바뀌었으면 WriteRaceError. */
async function write(
  supabase: SupabaseClient,
  userId: string,
  stored: StoredProgress | null,
  state: ProgressState,
): Promise<number> {
  if (stored === null) {
    const { data, error } = await supabase
      .from(TABLE)
      .insert({ user_id: userId, data: state })
      .select("revision")
      .single<{ revision: number }>();
    if (error?.code === "23505") throw new WriteRaceError();
    if (error) throw error;
    return data.revision;
  }
  const { data, error } = await supabase
    .from(TABLE)
    .update({ data: state })
    .eq("user_id", userId)
    .eq("revision", stored.revision)
    .select("revision")
    .maybeSingle<{ revision: number }>();
  if (error) throw error;
  if (!data) throw new WriteRaceError();
  return data.revision;
}

export async function GET(): Promise<Response> {
  const session = await readSession("progress-get");
  if (session instanceof Response) return session;
  const limited = await rateLimit(`progress-read:${session.userId}`, READ_LIMIT);
  if (!limited.ok) return fail(429, PROGRESS_MESSAGES.rateLimited, { "Retry-After": String(limited.retryAfter) });
  try {
    const stored = await readStored(session.supabase, session.userId);
    // 읽을 수 없는 값은 "계정 기록 없음"으로 알린다. 브라우저가 빈 기록을 받아 자기 기록을 지우지 않게 한다.
    return ok({ state: stored && !stored.corrupt ? stored.state : null, revision: stored?.revision ?? null });
  } catch (error) {
    reportError(error, { route: "progress-get", step: "read" });
    return fail(500, PROGRESS_MESSAGES.server);
  }
}

/** 본문을 MAX_BODY_BYTES까지만 읽는다(Content-Length가 없거나 거짓이어도 넘으면 바로 멈춘다). */
async function readBody(request: Request): Promise<unknown> {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES || !request.body) return undefined;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        return undefined;
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
  } catch {
    return undefined;
  }
}

export async function PUT(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return fail(403, PROGRESS_MESSAGES.forbidden);
  const session = await readSession("progress-put");
  if (session instanceof Response) return session;
  const limited = await rateLimit(`progress-write:${session.userId}`, WRITE_LIMIT);
  if (!limited.ok) return fail(429, PROGRESS_MESSAGES.rateLimited, { "Retry-After": String(limited.retryAfter) });

  const body = parsePutBody(await readBody(request));
  if (!body) return fail(400, PROGRESS_MESSAGES.invalid);

  try {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      const stored = await readStored(session.supabase, session.userId);
      const decision = decideWrite(stored, body);
      const next = capState(decision.state);
      if (!next) return fail(400, PROGRESS_MESSAGES.invalid);
      try {
        const revision = await write(session.supabase, session.userId, stored, next);
        return ok({ state: next, revision });
      } catch (error) {
        if (!(error instanceof WriteRaceError)) throw error;
      }
    }
    return fail(409, PROGRESS_MESSAGES.conflict, { "Retry-After": "2" });
  } catch (error) {
    reportError(error, { route: "progress-put", step: "write" });
    return fail(500, PROGRESS_MESSAGES.server);
  }
}

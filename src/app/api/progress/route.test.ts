import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ProgressState } from "@/lib/progress/types";

/*
 * 라우트 통합 테스트. Supabase는 learning_progress 한 표만 흉내 낸 메모리 가짜로 바꾼다
 * (0034 트리거처럼 넣을 때 revision 1, 바꿀 때마다 +1, user_id가 다른 행은 보이지 않음 = RLS).
 */

interface Row {
  user_id: string;
  data: unknown;
  revision: number;
}

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  limit: vi.fn(),
  rows: new Map<string, Row>(),
  /** 다음 update 직전에 한 번 실행(다른 기기가 끼어든 상황 재현) */
  beforeUpdate: null as null | (() => void),
  failRead: false,
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/monitoring", () => ({ reportError: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: mocks.limit }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { getUser: mocks.getUser }, from: () => fakeTable() }),
}));

function currentUser(): string {
  return "user-1";
}

function fakeTable() {
  const filters: Record<string, unknown> = {};
  let op: "select" | "insert" | "update" = "select";
  let payload: Record<string, unknown> = {};
  const visible = (): Row | undefined => {
    const row = mocks.rows.get(String(filters.user_id));
    if (!row || row.user_id !== currentUser()) return undefined;
    if (filters.revision !== undefined && row.revision !== filters.revision) return undefined;
    return row;
  };
  const run = (): { data: unknown; error: unknown } => {
    if (op === "select") {
      if (mocks.failRead) return { data: null, error: new Error("db down") };
      const row = visible();
      return { data: row ? { data: row.data, revision: row.revision } : null, error: null };
    }
    if (op === "insert") {
      const userId = String(payload.user_id);
      if (userId !== currentUser()) return { data: null, error: { code: "42501" } };
      if (mocks.rows.has(userId)) return { data: null, error: { code: "23505" } };
      mocks.rows.set(userId, { user_id: userId, data: payload.data, revision: 1 });
      return { data: { revision: 1 }, error: null };
    }
    mocks.beforeUpdate?.();
    mocks.beforeUpdate = null;
    const row = visible();
    if (!row) return { data: null, error: null };
    const next = { ...row, data: payload.data, revision: row.revision + 1 };
    mocks.rows.set(row.user_id, next);
    return { data: { revision: next.revision }, error: null };
  };
  const chain = {
    select: () => chain,
    insert: (p: Record<string, unknown>) => ((op = "insert"), (payload = p), chain),
    update: (p: Record<string, unknown>) => ((op = "update"), (payload = p), chain),
    eq: (k: string, v: unknown) => ((filters[k] = v), chain),
    maybeSingle: async () => run(),
    single: async () => run(),
  };
  return chain;
}

import { GET, PUT } from "./route";

const URL_ = "https://promptfit.test/api/progress";
const T1 = "2026-12-01T01:00:00.000Z";
const T2 = "2026-12-02T01:00:00.000Z";

function state(patch: Partial<ProgressState> = {}): ProgressState {
  return { version: 1, lessons: {}, lastPosition: {}, badges: {}, waitlist: [], bookmarks: [], ...patch };
}

function put(body: unknown, origin: string | null = "https://promptfit.test"): Request {
  const headers = new Headers({ "content-type": "application/json" });
  if (origin) headers.set("origin", origin);
  return new Request(URL_, { method: "PUT", headers, body: typeof body === "string" ? body : JSON.stringify(body) });
}

async function dataOf(res: Response) {
  const body = (await res.json()) as { success: boolean; data: { state: ProgressState | null; revision: number | null } };
  expect(body.success).toBe(true);
  return body.data;
}

beforeEach(() => {
  mocks.rows.clear();
  mocks.beforeUpdate = null;
  mocks.failRead = false;
  mocks.getUser.mockReset().mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
  mocks.limit.mockReset().mockResolvedValue({ ok: true, retryAfter: 0 });
});

describe("GET /api/progress", () => {
  it("로그인 안 했으면 401", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    expect((await GET()).status).toBe(401);
  });

  it("기록이 없으면 state·revision 모두 null, no-store", async () => {
    const res = await GET();
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await dataOf(res)).toEqual({ state: null, revision: null });
  });

  it("다른 회원의 행은 보이지 않는다", async () => {
    mocks.rows.set("user-2", { user_id: "user-2", data: state({ waitlist: ["x"] }), revision: 3 });
    expect(await dataOf(await GET())).toEqual({ state: null, revision: null });
  });

  it("요청 제한을 회원 id 키로 걸고, 넘으면 429 + Retry-After", async () => {
    mocks.limit.mockResolvedValue({ ok: false, retryAfter: 42 });
    const res = await GET();
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("42");
    expect(mocks.limit).toHaveBeenCalledWith("progress-read:user-1", expect.objectContaining({ limit: 60 }));
  });

  it("DB 오류면 500", async () => {
    mocks.failRead = true;
    expect((await GET()).status).toBe(500);
  });
});

describe("PUT /api/progress", () => {
  it("다른 출처·출처 없음은 403이고 저장하지 않는다", async () => {
    for (const origin of ["https://evil.test", null]) {
      expect((await PUT(put({ state: state(), baseRevision: null }, origin))).status).toBe(403);
    }
    expect(mocks.rows.size).toBe(0);
  });

  it("로그인 안 했으면 401", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: { message: "no" } });
    expect((await PUT(put({ state: state(), baseRevision: null }))).status).toBe(401);
  });

  it("형식이 틀리거나 상한을 넘으면 400", async () => {
    const bad = [
      "not json",
      {},
      { state: { ...state(), version: 2 }, baseRevision: null },
      { state: { ...state(), extra: 1 }, baseRevision: null },
      { state: state({ waitlist: Array.from({ length: 101 }, (_, i) => `c${i}`) }), baseRevision: null },
      { state: state({ bookmarks: [{ type: "lesson", id: "a", href: "https://evil.test", title: "t", at: T1 }] }), baseRevision: null },
      { state: state(), baseRevision: -1 },
    ];
    for (const body of bad) expect((await PUT(put(body))).status).toBe(400);
    expect(mocks.rows.size).toBe(0);
  });

  it("본문이 너무 크면 400", async () => {
    const huge = state({ waitlist: ["x".repeat(250 * 1024)] });
    expect((await PUT(put({ state: huge, baseRevision: null }))).status).toBe(400);
  });

  it("처음 저장하면 revision 1, 학습한 날은 정리해 저장", async () => {
    const res = await PUT(put({ state: state({ activeDays: ["2026-12-02", "2026-12-01", "2026-12-02", "bad"] }), baseRevision: null }));
    const data = await dataOf(res);
    expect(data.revision).toBe(1);
    expect(data.state?.activeDays).toEqual(["2026-12-01", "2026-12-02"]);
    expect(mocks.limit).toHaveBeenCalledWith("progress-write:user-1", expect.objectContaining({ limit: 120 }));
  });

  it("같은 버전을 보고 고친 저장은 그대로 교체(북마크 해제가 반영된다)", async () => {
    const bm = { type: "lesson" as const, id: "a", href: "/a", title: "a", at: T1 };
    mocks.rows.set("user-1", { user_id: "user-1", data: state({ bookmarks: [bm] }), revision: 4 });
    const data = await dataOf(await PUT(put({ state: state(), baseRevision: 4 })));
    expect(data).toEqual({ state: state(), revision: 5 });
  });

  it("버전이 다르면(다른 기기가 먼저 저장) 합친다", async () => {
    mocks.rows.set("user-1", { user_id: "user-1", data: state({ waitlist: ["c1"] }), revision: 7 });
    const data = await dataOf(await PUT(put({ state: state({ waitlist: ["c2"] }), baseRevision: 5 })));
    expect(data.state?.waitlist).toEqual(["c1", "c2"]);
    expect(data.revision).toBe(8);
  });

  it("처음 로그인(baseRevision null)인데 계정 기록이 있으면 합친다", async () => {
    mocks.rows.set("user-1", {
      user_id: "user-1",
      data: state({ lessons: { l1: { lessonId: "l1", courseId: "b", tabsSeen: ["quiz"], completedAt: T2 } } }),
      revision: 2,
    });
    const local = state({ lessons: { l1: { lessonId: "l1", courseId: "b", tabsSeen: ["concept"], completedAt: T1 } } });
    const data = await dataOf(await PUT(put({ state: local, baseRevision: null })));
    expect(data.state?.lessons.l1).toEqual({ lessonId: "l1", courseId: "b", tabsSeen: ["concept", "quiz"], completedAt: T1 });
  });

  it("replace는 버전과 상관없이 바꾼다(기록 지우기)", async () => {
    mocks.rows.set("user-1", { user_id: "user-1", data: state({ waitlist: ["c1"] }), revision: 9 });
    const data = await dataOf(await PUT(put({ state: state(), baseRevision: 1, mode: "replace" })));
    expect(data.state).toEqual(state());
  });

  it("쓰는 순간 다른 기기가 끼어들면 다시 읽어 합친다", async () => {
    mocks.rows.set("user-1", { user_id: "user-1", data: state({ waitlist: ["c1"] }), revision: 1 });
    mocks.beforeUpdate = () => {
      mocks.rows.set("user-1", { user_id: "user-1", data: state({ waitlist: ["c1", "c3"] }), revision: 2 });
    };
    const data = await dataOf(await PUT(put({ state: state({ waitlist: ["c1", "c2"] }), baseRevision: 1 })));
    expect(data.state?.waitlist).toEqual(["c1", "c2", "c3"]);
    expect(data.revision).toBe(3);
  });

  it("합친 결과가 상한을 넘으면 상한까지 잘라 저장한다", async () => {
    const many = (p: string) => Array.from({ length: 80 }, (_, i) => `${p}${String(i).padStart(2, "0")}`);
    mocks.rows.set("user-1", { user_id: "user-1", data: state({ waitlist: many("a") }), revision: 2 });
    const data = await dataOf(await PUT(put({ state: state({ waitlist: many("b") }), baseRevision: null })));
    expect(data.state?.waitlist).toHaveLength(100);
  });

  it("Content-Length 없이 큰 본문을 보내도 상한에서 멈추고 400", async () => {
    const big = JSON.stringify({ state: state({ waitlist: ["x".repeat(300 * 1024)] }), baseRevision: null });
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(big));
        controller.close();
      },
    });
    const req = new Request(URL_, {
      method: "PUT",
      headers: { origin: "https://promptfit.test", "content-type": "application/json" },
      body: stream,
      duplex: "half",
    } as RequestInit);
    expect((await PUT(req)).status).toBe(400);
  });

  it("읽을 수 없는 저장값은 GET에서 '기록 없음'(state null)으로 알린다", async () => {
    mocks.rows.set("user-1", { user_id: "user-1", data: { version: 1 }, revision: 4 });
    expect(await dataOf(await GET())).toEqual({ state: null, revision: 4 });
  });

  it("저장된 값이 손상됐으면 빈 기록으로 보고 합친다", async () => {
    mocks.rows.set("user-1", { user_id: "user-1", data: { version: 1 }, revision: 1 });
    const data = await dataOf(await PUT(put({ state: state({ waitlist: ["c1"] }), baseRevision: null })));
    expect(data.state?.waitlist).toEqual(["c1"]);
  });
});

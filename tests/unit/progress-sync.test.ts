import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProgressState } from "@/lib/progress/types";

/*
 * 브라우저 쪽 계정 동기화(sync.ts). fetch를 메모리 가짜 서버로 바꾸고 시계는 가짜 타이머로 돌린다.
 * 가짜 서버는 라우트와 같은 충돌 규칙(sync-rules.ts)을 쓴다.
 */

type Modules = {
  sync: typeof import("@/lib/progress/sync");
  store: typeof import("@/lib/progress/store");
  status: typeof import("@/lib/progress/sync-status");
  rules: typeof import("@/lib/progress/sync-rules");
};

const PROGRESS_KEY = "promptfit:progress:v1";
const META_KEY = "promptfit:progress:sync:v1";
const lesson = (n: number) => ({ id: `l${n}`, slug: `lesson-${n}`, title: `강의 ${n}`, order: n });

function state(patch: Partial<ProgressState> = {}): ProgressState {
  return { version: 1, lessons: {}, lastPosition: {}, badges: {}, waitlist: [], bookmarks: [], ...patch };
}

interface FakeServer {
  stored: { state: ProgressState; revision: number } | null;
  /** 다음 응답들을 강제로 정한다(없으면 정상 처리) */
  next: Array<"offline" | 401 | 400 | 500 | 429>;
  puts: Array<{ state: ProgressState; baseRevision: number | null; mode: string; keepalive: boolean }>;
  gets: number;
}

let server: FakeServer;
let m: Modules;
const started: Array<{ stop(): void }> = [];

function start(userId: string) {
  const s = m.sync.startProgressSync(userId);
  started.push(s);
  return s;
}

async function load(): Promise<Modules> {
  vi.resetModules();
  return {
    sync: await import("@/lib/progress/sync"),
    store: await import("@/lib/progress/store"),
    status: await import("@/lib/progress/sync-status"),
    rules: await import("@/lib/progress/sync-rules"),
  };
}

function respond(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
}

function installFetch(): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init: RequestInit) => {
      const forced = server.next.shift();
      if (forced === "offline") throw new TypeError("Failed to fetch");
      if (forced === 429) return respond(429, { success: false, error: { message: "x" } }, { "retry-after": "7" });
      if (forced !== undefined) return respond(forced, { success: false, error: { message: "x" } });
      if (init.method === "GET") {
        server.gets += 1;
        return respond(200, { success: true, data: { state: server.stored?.state ?? null, revision: server.stored?.revision ?? null } });
      }
      const body = JSON.parse(String(init.body)) as { state: ProgressState; baseRevision: number | null; mode: "sync" | "replace" };
      server.puts.push({ ...body, keepalive: init.keepalive === true });
      const decision = m.rules.decideWrite(server.stored, body);
      server.stored = { state: decision.state, revision: (server.stored?.revision ?? 0) + 1 };
      return respond(200, { success: true, data: server.stored });
    }),
  );
}

/** 대기 중인 fetch·타이머를 모두 끝낸다. */
async function settle(ms = 0): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms);
  for (let i = 0; i < 5; i += 1) await vi.advanceTimersByTimeAsync(0);
}

function seedLocal(s: ProgressState): void {
  window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(s));
}

function meta(): { owner: string | null; revision: number | null } {
  return JSON.parse(window.localStorage.getItem(META_KEY) ?? "null") as { owner: string | null; revision: number | null };
}

beforeEach(async () => {
  vi.useFakeTimers();
  window.localStorage.clear();
  server = { stored: null, next: [], puts: [], gets: 0 };
  installFetch();
  m = await load();
});

afterEach(() => {
  started.splice(0).forEach((s) => s.stop());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("로그인할 때", () => {
  it("비회원 기록 + 계정 기록 → 합쳐서 양쪽에 남긴다", async () => {
    seedLocal(state({ waitlist: ["local"] }));
    server.stored = { state: state({ waitlist: ["remote"] }), revision: 3 };
    const s = start("user-1");
    await settle();
    expect(m.store.progressStore.getSnapshot().waitlist).toEqual(["local", "remote"]);
    expect(server.stored?.state.waitlist).toEqual(["local", "remote"]);
    expect(server.puts).toHaveLength(1);
    expect(meta()).toMatchObject({ owner: "user-1", revision: 4 });
    expect(m.status.getSyncStatus()).toBe("saved");
    s.stop();
    expect(m.status.getSyncStatus()).toBe("off");
  });

  it("계정 기록이 없으면 이 브라우저 기록을 올린다", async () => {
    seedLocal(state({ waitlist: ["local"] }));
    start("user-1");
    await settle();
    expect(server.puts[0]).toMatchObject({ baseRevision: null, mode: "sync" });
    expect(server.stored?.state.waitlist).toEqual(["local"]);
  });

  it("둘 다 비었으면 아무것도 올리지 않는다", async () => {
    start("user-1");
    await settle();
    expect(server.puts).toHaveLength(0);
    expect(m.status.getSyncStatus()).toBe("saved");
  });

  it("다른 회원이 쓰던 브라우저면 합치지 않고 계정 기록으로 바꾼다", async () => {
    seedLocal(state({ waitlist: ["someone-else"] }));
    window.localStorage.setItem(META_KEY, JSON.stringify({ owner: "user-2", revision: 9, syncedHash: "x" }));
    server.stored = { state: state({ waitlist: ["mine"] }), revision: 1 };
    start("user-1");
    await settle();
    expect(m.store.progressStore.getSnapshot().waitlist).toEqual(["mine"]);
    expect(server.puts).toHaveLength(0);
    expect(meta().owner).toBe("user-1");
  });

  it("보낼 변경이 없으면 계정 기록을 그대로 받는다(다른 기기에서 지운 것도 반영)", async () => {
    seedLocal(state({ waitlist: ["a", "b"] }));
    server.stored = { state: state({ waitlist: ["a", "b"] }), revision: 1 };
    const first = start("user-1");
    await settle();
    first.stop();
    server.stored = { state: state({ waitlist: ["a"] }), revision: 2 };
    start("user-1");
    await settle();
    expect(m.store.progressStore.getSnapshot().waitlist).toEqual(["a"]);
    expect(server.puts).toHaveLength(0);
  });

  it("오프라인에서 지운 것은 계정 기록이 그대로면 그대로 반영한다", async () => {
    server.stored = { state: state({ waitlist: ["a", "b"] }), revision: 1 };
    const first = start("user-1");
    await settle();
    first.stop();
    m.store.progressStore.toggleWaitlist("b");
    start("user-1");
    await settle();
    expect(server.stored?.state.waitlist).toEqual(["a"]);
    expect(server.puts.at(-1)).toMatchObject({ baseRevision: 1 });
  });
});

describe("로그인한 뒤 변경", () => {
  it("변경을 모아(3초) 한 번에 보낸다", async () => {
    start("user-1");
    await settle();
    m.store.progressStore.markTabSeen("c1", lesson(1), "concept");
    m.store.progressStore.completeLesson("c1", "l1");
    expect(m.status.getSyncStatus()).toBe("pending");
    await settle(2000);
    expect(server.puts).toHaveLength(0);
    await settle(1000);
    expect(server.puts).toHaveLength(1);
    expect(server.stored?.state.lessons.l1?.completedAt).toBeTruthy();
    expect(m.status.getSyncStatus()).toBe("saved");
  });

  it("연결이 끊기면 이 브라우저에 남기고, 연결되면 다시 보낸다", async () => {
    start("user-1");
    await settle();
    server.next.push("offline");
    m.store.progressStore.toggleWaitlist("c1");
    await settle(3000);
    expect(m.status.getSyncStatus()).toBe("offline");
    expect(m.store.progressStore.getSnapshot().waitlist).toEqual(["c1"]);
    window.dispatchEvent(new Event("online"));
    await settle();
    expect(server.stored?.state.waitlist).toEqual(["c1"]);
    expect(m.status.getSyncStatus()).toBe("saved");
  });

  it("서버 오류면 점점 길게 기다렸다 다시 보낸다, 429는 Retry-After를 따른다", async () => {
    start("user-1");
    await settle();
    server.next.push(500, 429);
    m.store.progressStore.toggleWaitlist("c1");
    await settle(3000);
    expect(m.status.getSyncStatus()).toBe("error");
    await settle(5000);
    expect(server.puts).toHaveLength(0);
    await settle(7000);
    expect(server.stored?.state.waitlist).toEqual(["c1"]);
  });

  it("형식 오류(400)는 다시 보내지 않고 기록은 남긴다", async () => {
    start("user-1");
    await settle();
    server.next.push(400);
    m.store.progressStore.toggleWaitlist("c1");
    await settle(3000);
    await settle(10 * 60_000);
    expect(m.status.getSyncStatus()).toBe("error");
    expect(server.puts).toHaveLength(0);
    expect(m.store.progressStore.getSnapshot().waitlist).toEqual(["c1"]);
  });

  it("로그인이 풀리면(401) 멈춘다", async () => {
    start("user-1");
    await settle();
    server.next.push(401);
    m.store.progressStore.toggleWaitlist("c1");
    await settle(3000);
    expect(m.status.getSyncStatus()).toBe("off");
    m.store.progressStore.toggleWaitlist("c2");
    await settle(3000);
    expect(server.puts).toHaveLength(0);
  });

  it("탭을 숨기면 기다리지 않고 keepalive로 바로 보낸다", async () => {
    start("user-1");
    await settle();
    m.store.progressStore.toggleWaitlist("c1");
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    await settle();
    expect(server.puts[0]?.keepalive).toBe(true);
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
  });

  it("다른 기기가 먼저 저장했으면 서버가 합친 결과를 받는다", async () => {
    server.stored = { state: state({ waitlist: ["a"] }), revision: 1 };
    start("user-1");
    await settle();
    server.stored = { state: state({ waitlist: ["a", "other-device"] }), revision: 2 };
    m.store.progressStore.toggleWaitlist("mine");
    await settle(3000);
    expect(m.store.progressStore.getSnapshot().waitlist).toEqual(["a", "mine", "other-device"]);
  });
});

describe("리뷰에서 찾은 경합", () => {
  it("불러오는 사이 저장이 끝났으면 옛 GET 응답으로 덮지 않는다", async () => {
    start("user-1");
    await settle();
    // 다음 GET 응답을 늦춘다
    let releaseGet: (() => void) | undefined;
    const original = globalThis.fetch;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        if (init.method === "GET") {
          const stale = { state: server.stored?.state ?? null, revision: server.stored?.revision ?? null };
          await new Promise<void>((r) => (releaseGet = r));
          return respond(200, { success: true, data: stale });
        }
        return original(url, init);
      }),
    );
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    await vi.advanceTimersByTimeAsync(61_000);
    document.dispatchEvent(new Event("visibilitychange"));
    m.store.progressStore.toggleWaitlist("new");
    await settle(3000);
    expect(server.stored?.state.waitlist).toEqual(["new"]);
    releaseGet?.();
    await settle();
    expect(m.store.progressStore.getSnapshot().waitlist).toEqual(["new"]);
  });

  it("저장 중에 기록을 지우면 서버가 합친 옛 기록이 되살아나지 않는다", async () => {
    server.stored = { state: state({ waitlist: ["a"] }), revision: 1 };
    start("user-1");
    await settle();
    server.stored = { state: state({ waitlist: ["a", "other"] }), revision: 2 };
    m.store.progressStore.toggleWaitlist("mine");
    await vi.advanceTimersByTimeAsync(3000); // PUT 시작(응답 전)
    m.store.progressStore.reset();
    m.sync.replaceRemoteProgress();
    await settle();
    expect(m.store.progressStore.getSnapshot().waitlist).toEqual([]);
    expect(server.stored?.state.waitlist).toEqual([]);
    expect(server.puts.at(-1)?.mode).toBe("replace");
  });

  it("첫 불러오기가 실패해 기다리는 중에 지워도 불러오기는 다시 시도되고 지운 기록이 올라간다", async () => {
    server.stored = { state: state({ waitlist: ["a"] }), revision: 1 };
    server.next.push(500);
    start("user-1");
    await settle();
    expect(m.status.getSyncStatus()).toBe("error");
    m.store.progressStore.reset();
    m.sync.replaceRemoteProgress();
    await settle(5000);
    expect(server.stored?.state.waitlist).toEqual([]);
    expect(server.puts.at(-1)?.mode).toBe("replace");
  });

  it("401 뒤 탭이 다시 보이면 불러오기부터 다시 시도한다", async () => {
    server.next.push(401);
    start("user-1");
    await settle();
    expect(m.status.getSyncStatus()).toBe("off");
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    await settle();
    expect(m.status.getSyncStatus()).toBe("saved");
  });

  it("실패 뒤 기다리는 동안 새 변경이 와도 기다림을 줄이지 않는다", async () => {
    start("user-1");
    await settle();
    server.next.push(429);
    m.store.progressStore.toggleWaitlist("c1");
    await settle(3000); // 429 → 7초 뒤
    m.store.progressStore.toggleWaitlist("c2");
    await settle(3000);
    expect(server.puts).toHaveLength(0);
    await settle(4000);
    expect(server.stored?.state.waitlist).toEqual(["c1", "c2"]);
  });
});

describe("기록 지우기", () => {
  it("계정 기록도 지운 기록으로 바꾼다(합치지 않는다)", async () => {
    server.stored = { state: state({ waitlist: ["a"] }), revision: 5 };
    start("user-1");
    await settle();
    server.stored = { state: state({ waitlist: ["a", "other-device"] }), revision: 6 };
    m.store.progressStore.reset();
    m.sync.replaceRemoteProgress();
    await settle();
    expect(server.puts.at(-1)?.mode).toBe("replace");
    expect(server.stored?.state.waitlist).toEqual([]);
    expect(m.store.progressStore.getSnapshot().waitlist).toEqual([]);
  });

  it("로그인 전에는 아무것도 보내지 않는다", async () => {
    m.store.progressStore.reset();
    m.sync.replaceRemoteProgress();
    await settle();
    expect(server.puts).toHaveLength(0);
  });
});

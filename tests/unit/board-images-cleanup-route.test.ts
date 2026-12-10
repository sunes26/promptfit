// @vitest-environment node
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const SECRET = "s".repeat(32);

const mocks = vi.hoisted(() => ({
  admin: { current: null as unknown },
  orphans: vi.fn(),
  purged: vi.fn(),
  remove: vi.fn(),
  del: vi.fn(),
  reportError: vi.fn(),
  calls: [] as { step: string; args: unknown[] }[],
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => mocks.admin.current }));
vi.mock("@/lib/monitoring", () => ({ reportError: mocks.reportError }));

import { GET } from "@/app/api/cron/board-images-cleanup/route";

function recorder(result: () => unknown, label: string) {
  const chain: Record<string, unknown> = {};
  const proxy: unknown = new Proxy(chain, {
    get(_t, prop: string) {
      if (prop === "then")
        return (resolve: (v: unknown) => unknown) => Promise.resolve(result()).then(resolve);
      return (...args: unknown[]) => {
        mocks.calls.push({ step: `${label}.${prop}`, args });
        return proxy;
      };
    },
  });
  return proxy;
}

function call(secret: string | null = SECRET): Promise<Response> {
  const headers = new Headers();
  if (secret) headers.set("authorization", `Bearer ${secret}`);
  return GET(new Request("https://promptfit.test/api/cron/board-images-cleanup", { headers }));
}

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", SECRET);
  mocks.calls.length = 0;
  mocks.orphans.mockReset().mockReturnValue({ data: [], error: null });
  mocks.purged.mockReset().mockReturnValue({ data: [], error: null });
  mocks.remove.mockReset().mockResolvedValue({ data: [], error: null });
  mocks.del.mockReset().mockReturnValue({ error: null });
  mocks.reportError.mockReset();
  mocks.admin.current = {
    from: () => ({
      select: (columns: string) =>
        columns.includes("board_posts")
          ? recorder(mocks.purged, "purged")
          : recorder(mocks.orphans, "orphans"),
      delete: () => recorder(mocks.del, "delete"),
    }),
    storage: { from: (bucket: string) => ({ remove: (paths: string[]) => mocks.remove(bucket, paths) }) },
  };
});

describe("GET /api/cron/board-images-cleanup", () => {
  it("비밀값이 없거나 틀리면 401이고 아무것도 읽지 않는다", async () => {
    expect((await call(null)).status).toBe(401);
    expect((await call("x".repeat(32))).status).toBe(401);
    expect(mocks.orphans).not.toHaveBeenCalled();
  });

  it("CRON_SECRET이 설정되지 않았거나 너무 짧으면 어떤 헤더로도 거부한다(fail closed)", async () => {
    for (const configured of ["", "short"]) {
      vi.stubEnv("CRON_SECRET", configured);
      for (const header of [`Bearer ${configured}`, "Bearer undefined", "Bearer ", ""]) {
        const res = await GET(
          new Request("https://promptfit.test/api/cron/board-images-cleanup", {
            headers: { authorization: header },
          }),
        );
        expect(res.status, `${configured}|${header}`).toBe(401);
      }
    }
    vi.stubEnv("CRON_SECRET", undefined as unknown as string);
    expect((await call("undefined")).status).toBe(401);
    expect(mocks.orphans).not.toHaveBeenCalled();
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("관리자 키가 없으면 503", async () => {
    mocks.admin.current = null;
    expect((await call()).status).toBe(503);
  });

  it("지울 것이 없으면 아무것도 지우지 않는다", async () => {
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, data: { removed: 0, orphaned: 0, purged: 0 } });
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("24시간 지난 미첨부와 purged 글의 사진을 고르고, 파일을 먼저 지운 뒤 기록 행을 지운다", async () => {
    mocks.orphans.mockReturnValue({ data: [{ id: "a", path: "u/a.png" }], error: null });
    mocks.purged.mockReturnValue({
      data: [{ id: "b", path: "u/b.jpg", board_posts: { purged_at: "x" } }],
      error: null,
    });
    const before = Date.now();
    const res = await call();
    expect(await res.json()).toEqual({ success: true, data: { removed: 2, orphaned: 1, purged: 1 } });

    expect(mocks.remove).toHaveBeenCalledWith("board-images", ["u/a.png", "u/b.jpg"]);
    expect(mocks.del).toHaveBeenCalledTimes(1);
    expect(mocks.calls).toContainEqual({ step: "delete.in", args: ["id", ["a", "b"]] });
    expect(mocks.remove.mock.invocationCallOrder[0]).toBeLessThan(mocks.del.mock.invocationCallOrder[0]);

    const isNull = mocks.calls.find((c) => c.step === "orphans.is");
    expect(isNull?.args).toEqual(["post_id", null]);
    const lt = mocks.calls.find((c) => c.step === "orphans.lt");
    expect(lt?.args[0]).toBe("created_at");
    const cutoff = Date.parse(lt?.args[1] as string);
    expect(before - cutoff).toBeGreaterThanOrEqual(24 * 3600_000 - 1000);
    expect(before - cutoff).toBeLessThan(24 * 3600_000 + 5000);
    expect(mocks.calls.find((c) => c.step === "orphans.limit")?.args).toEqual([200]);
    expect(mocks.calls.find((c) => c.step === "purged.not")?.args).toEqual([
      "board_posts.purged_at",
      "is",
      null,
    ]);
  });

  it("미첨부가 200장이면 purged는 조회하지 않고, 아니면 남은 자리만큼만 가져온다", async () => {
    mocks.orphans.mockReturnValue({
      data: Array.from({ length: 200 }, (_, i) => ({ id: `i${i}`, path: `u/${i}.png` })),
      error: null,
    });
    await call();
    expect(mocks.purged).not.toHaveBeenCalled();

    mocks.calls.length = 0;
    mocks.orphans.mockReturnValue({
      data: Array.from({ length: 150 }, (_, i) => ({ id: `i${i}`, path: `u/${i}.png` })),
      error: null,
    });
    await call();
    expect(mocks.calls.find((c) => c.step === "purged.limit")?.args).toEqual([50]);
  });

  it("파일 지우기가 실패하면 기록 행은 남기고 500", async () => {
    mocks.orphans.mockReturnValue({ data: [{ id: "a", path: "u/a.png" }], error: null });
    mocks.remove.mockResolvedValue({ data: null, error: { message: "storage down" } });
    const res = await call();
    expect(res.status).toBe(500);
    expect(mocks.del).not.toHaveBeenCalled();
    expect(mocks.reportError).toHaveBeenCalled();
  });

  it("vercel.json에 매일 한 번 등록되어 있다", () => {
    const config = JSON.parse(readFileSync("vercel.json", "utf8")) as {
      crons: { path: string; schedule: string }[];
    };
    expect(config.crons).toContainEqual({ path: "/api/cron/board-images-cleanup", schedule: "30 19 * * *" });
  });
});

import { describe, expect, it, vi } from "vitest";
import { boardPostExists } from "./post-exists";

const ENV = { url: "https://abc.supabase.co", publishableKey: "sb_publishable_test_key_1234567890" };

function fetchReturning(body: unknown, ok = true): typeof fetch {
  return vi.fn(async () => ({ ok, json: async () => body }) as Response) as unknown as typeof fetch;
}

describe("boardPostExists", () => {
  it("숫자가 아니거나 정규형이 아닌 id는 DB를 부르지 않고 false", async () => {
    const fetchImpl = fetchReturning([{ id: 1 }]);
    for (const raw of ["abc", "007", "0", "-1", "1.5", "1234567", ""]) {
      expect(await boardPostExists(raw, { env: ENV, fetchImpl })).toBe(false);
    }
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("DB에 보이는 글이 있으면 true, 없으면 false", async () => {
    expect(await boardPostExists("12", { env: ENV, fetchImpl: fetchReturning([{ id: 12 }]) })).toBe(true);
    expect(await boardPostExists("12", { env: ENV, fetchImpl: fetchReturning([]) })).toBe(false);
  });

  it("publishable 키로 visible 글만 한 줄 조회한다", async () => {
    const fetchImpl = fetchReturning([{ id: 7 }]);
    await boardPostExists("7", { env: ENV, fetchImpl });
    const [url, init] = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${ENV.url}/rest/v1/board_posts?select=id&id=eq.7&status=eq.visible&limit=1`);
    expect((init.headers as Record<string, string>).apikey).toBe(ENV.publishableKey);
  });

  it("DB 오류·네트워크 오류는 '있다'로 보고 페이지가 판단하게 넘긴다(장애를 404로 만들지 않는다)", async () => {
    expect(await boardPostExists("7", { env: ENV, fetchImpl: fetchReturning({}, false) })).toBe(true);
    const failing = vi.fn(async () => {
      throw new Error("network");
    }) as unknown as typeof fetch;
    expect(await boardPostExists("7", { env: ENV, fetchImpl: failing })).toBe(true);
  });

  it("env가 없으면 시드에서 찾는다", async () => {
    expect(await boardPostExists("1", { env: null })).toBe(true);
    expect(await boardPostExists("999999", { env: null })).toBe(false);
  });
});

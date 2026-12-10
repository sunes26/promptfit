// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  env: { current: { url: "https://x.supabase.co", publishableKey: "k".repeat(30) } as unknown },
  getUser: vi.fn(),
  insert: vi.fn(),
  upload: vi.fn(),
  rateLimit: vi.fn(),
  reencode: vi.fn(),
  reportError: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/env", () => ({ readSupabaseEnv: () => mocks.env.current }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getUser: mocks.getUser },
    from: (table: string) => ({ insert: (row: unknown) => mocks.insert(table, row) }),
    storage: { from: (bucket: string) => ({ upload: (...args: unknown[]) => mocks.upload(bucket, ...args) }) },
  }),
}));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: mocks.rateLimit }));
vi.mock("@/lib/board/image-process", () => ({ reencodeBoardImage: mocks.reencode }));
vi.mock("@/lib/monitoring", () => ({ reportError: mocks.reportError }));

import { POST } from "@/app/api/board/images/route";
import { BOARD_IMAGE_MAX_BYTES } from "@/lib/board/image-format";

const URL_ = "https://promptfit.test/api/board/images";
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const USER = "11111111-1111-4111-8111-111111111111";

function request(init: { origin?: string | null; file?: Blob | string | null; size?: number } = {}): NextRequest {
  const headers = new Headers();
  if (init.origin !== null) headers.set("origin", init.origin ?? "https://promptfit.test");
  const form = new FormData();
  const file = init.file === undefined ? new File([new Uint8Array(PNG)], "a.png", { type: "image/png" }) : init.file;
  if (file !== null) form.append("file", file);
  return new NextRequest(URL_, { method: "POST", headers, body: form });
}

async function errorOf(res: Response): Promise<string> {
  return ((await res.json()) as { error: string }).error;
}

beforeEach(() => {
  mocks.env.current = { url: "https://x.supabase.co", publishableKey: "k".repeat(30) };
  mocks.getUser.mockReset().mockResolvedValue({ data: { user: { id: USER } }, error: null });
  mocks.insert.mockReset().mockResolvedValue({ error: null });
  mocks.upload.mockReset().mockResolvedValue({ error: null });
  mocks.rateLimit.mockReset().mockResolvedValue({ ok: true, retryAfter: 0 });
  mocks.reencode.mockReset().mockImplementation(async (input: Buffer) => input);
  mocks.reportError.mockReset();
});

describe("POST /api/board/images", () => {
  it("같은 출처가 아니면 403이고 아무것도 하지 않는다", async () => {
    for (const origin of ["https://evil.test", null]) {
      const res = await POST(request({ origin }));
      expect(res.status).toBe(403);
    }
    expect(mocks.getUser).not.toHaveBeenCalled();
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it("Supabase 설정이 없으면 503", async () => {
    mocks.env.current = null;
    expect((await POST(request())).status).toBe(503);
  });

  it("로그인하지 않았으면 401", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: { message: "no session" } });
    const res = await POST(request());
    expect(res.status).toBe(401);
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("10분 20장·하루 60장을 회원 id 키로 센다", async () => {
    await POST(request());
    expect(mocks.rateLimit).toHaveBeenNthCalledWith(1, `board-image-10m:${USER}`, { limit: 20, windowMs: 600_000 });
    expect(mocks.rateLimit).toHaveBeenNthCalledWith(2, `board-image-1d:${USER}`, { limit: 60, windowMs: 86_400_000 });
  });

  it("한도를 넘으면 429와 Retry-After", async () => {
    mocks.rateLimit.mockResolvedValue({ ok: false, retryAfter: 42 });
    const res = await POST(request());
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("42");
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("파일이 없거나 글자뿐이면 400", async () => {
    expect((await POST(request({ file: null }))).status).toBe(400);
    expect((await POST(request({ file: "not a file" }))).status).toBe(400);
  });

  it("4MB를 넘으면 413", async () => {
    const big = new File([new Uint8Array(BOARD_IMAGE_MAX_BYTES + 1)], "big.png", { type: "image/png" });
    const res = await POST(request({ file: big }));
    expect(res.status).toBe(413);
    expect(mocks.reencode).not.toHaveBeenCalled();
  });

  it("다시 인코딩한 결과가 4MB를 넘으면 413", async () => {
    mocks.reencode.mockResolvedValue(Buffer.alloc(BOARD_IMAGE_MAX_BYTES + 1));
    expect((await POST(request())).status).toBe(413);
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it("브라우저가 알려 준 MIME이 아니라 앞쪽 바이트로 판별하므로 거짓 MIME은 415", async () => {
    const fake = new File([new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>")], "a.png", { type: "image/png" });
    const res = await POST(request({ file: fake }));
    expect(res.status).toBe(415);
    expect(mocks.reencode).not.toHaveBeenCalled();
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it("MIME이 비어 있어도 실제 형식이 PNG면 통과한다", async () => {
    const png = new File([new Uint8Array(PNG)], "noext", { type: "" });
    expect((await POST(request({ file: png }))).status).toBe(200);
  });

  it("다시 인코딩에 실패하면 415", async () => {
    mocks.reencode.mockRejectedValue(new Error("Input buffer has corrupt header"));
    const res = await POST(request());
    expect(res.status).toBe(415);
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it("DB가 올리기를 거절하면(RLS 42501) 403과 안내 문구, 파일은 올리지 않는다", async () => {
    mocks.insert.mockResolvedValue({ error: { code: "42501", message: "new row violates row-level security policy" } });
    const res = await POST(request());
    expect(res.status).toBe(403);
    expect(await errorOf(res)).toMatch(/메일 인증/);
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it("기록 저장이 다른 이유로 실패하면 500", async () => {
    mocks.insert.mockResolvedValue({ error: { code: "XX000", message: "boom" } });
    const res = await POST(request());
    expect(res.status).toBe(500);
    expect(mocks.reportError).toHaveBeenCalled();
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it("파일 올리기가 실패하면 500", async () => {
    mocks.upload.mockResolvedValue({ error: { message: "storage down" } });
    const res = await POST(request());
    expect(res.status).toBe(500);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(mocks.reportError).toHaveBeenCalled();
  });

  it("성공하면 기록 행을 만든 뒤 본인 폴더에 올리고 이미지 주소를 돌려준다", async () => {
    const res = await POST(request());
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const json = (await res.json()) as { success: boolean; data: { url: string } };
    expect(json.success).toBe(true);
    const match = /^\/api\/board\/images\/([0-9a-f-]{36})\.png$/.exec(json.data.url);
    expect(match).not.toBeNull();
    const id = match![1];

    expect(mocks.insert).toHaveBeenCalledWith("board_images", { id, owner_id: USER, ext: "png", bytes: PNG.length });
    expect(mocks.upload).toHaveBeenCalledWith(
      "board-images",
      `${USER}/${id}.png`,
      expect.any(Buffer),
      { contentType: "image/png", upsert: false },
    );
    // 기록 행(경로가 정해짐)이 먼저, 파일은 그다음
    expect(mocks.insert.mock.invocationCallOrder[0]).toBeLessThan(mocks.upload.mock.invocationCallOrder[0]);
  });
});

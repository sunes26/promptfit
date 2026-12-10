// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  client: { current: null as unknown },
  row: vi.fn(),
  getUser: vi.fn(),
  download: vi.fn(),
  reportError: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/board/action-context", () => ({ resolveAnonymousClient: async () => mocks.client.current }));
vi.mock("@/lib/monitoring", () => ({ reportError: mocks.reportError }));

import { GET } from "@/app/api/board/images/[file]/route";

const ID = "123e4567-e89b-42d3-a456-426614174000";
const OWNER = "22222222-2222-4222-8222-222222222222";
const BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);

function call(file: string): Promise<Response> {
  return GET(new NextRequest(`https://promptfit.test/api/board/images/${file}`), {
    params: Promise.resolve({ file }),
  } as never);
}

beforeEach(() => {
  mocks.row.mockReset().mockResolvedValue({ data: { owner_id: OWNER, ext: "png", path: `${OWNER}/${ID}.png` }, error: null });
  mocks.getUser.mockReset().mockResolvedValue({ data: { user: null }, error: { message: "Auth session missing!" } });
  mocks.download.mockReset().mockResolvedValue({ data: new Blob([BYTES]), error: null });
  mocks.reportError.mockReset();
  mocks.client.current = {
    auth: { getUser: mocks.getUser },
    from: (table: string) => ({
      select: () => ({ eq: (_c: string, id: string) => ({ maybeSingle: () => mocks.row(table, id) }) }),
    }),
    storage: { from: (bucket: string) => ({ download: (path: string) => mocks.download(bucket, path) }),
    },
  };
});

describe("GET /api/board/images/[file]", () => {
  it("규칙에 맞지 않는 파일 이름은 DB를 보지 않고 404", async () => {
    for (const file of ["abc.jpg", `${ID}.svg`, `${ID}.JPG`, `../${ID}.png`, `${ID}.png.html`]) {
      const res = await call(file);
      expect(res.status, file).toBe(404);
    }
    expect(mocks.row).not.toHaveBeenCalled();
  });

  it("Supabase를 쓸 수 없으면 404", async () => {
    mocks.client.current = null;
    expect((await call(`${ID}.png`)).status).toBe(404);
  });

  it("볼 수 없거나(RLS) 없는 사진은 404이고 캐시하지 않는다", async () => {
    mocks.row.mockResolvedValue({ data: null, error: null });
    const res = await call(`${ID}.png`);
    expect(res.status).toBe(404);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(mocks.download).not.toHaveBeenCalled();
  });

  it("주소의 확장자가 기록과 다르면 404", async () => {
    expect((await call(`${ID}.jpg`)).status).toBe(404);
    expect(mocks.download).not.toHaveBeenCalled();
  });

  it("파일을 받지 못하면 404", async () => {
    mocks.download.mockResolvedValue({ data: null, error: { message: "Object not found" } });
    expect((await call(`${ID}.png`)).status).toBe(404);
  });

  it("남이 보면 5분 공개 캐시, 안전 헤더와 함께 바이트를 돌려준다", async () => {
    const res = await call(`${ID}.png`);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Content-Disposition")).toBe("inline");
    expect(res.headers.get("Content-Security-Policy")).toBe("default-src 'none'; img-src 'self'; style-src 'unsafe-inline'");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=300, s-maxage=300");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(BYTES);
    expect(mocks.download).toHaveBeenCalledWith("board-images", `${OWNER}/${ID}.png`);
  });

  it("다른 회원이 봐도 공개 캐시다", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "33333333-3333-4333-8333-333333333333" } }, error: null });
    expect((await call(`${ID}.png`)).headers.get("Cache-Control")).toBe("public, max-age=300, s-maxage=300");
  });

  it("올린 본인이 보면 private, no-store", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: OWNER } }, error: null });
    const res = await call(`${ID}.png`);
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("예상 못한 오류는 보고하고 500", async () => {
    mocks.row.mockRejectedValue(new Error("boom"));
    const res = await call(`${ID}.png`);
    expect(res.status).toBe(500);
    expect(mocks.reportError).toHaveBeenCalled();
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeSupabase, stepArg, type FakeSupabaseOptions } from "@/lib/board/fake-supabase.testing";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  readEnv: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
  revalidatePath: vi.fn(),
  reportError: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: mocks.createClient }));
vi.mock("@/lib/supabase/env", () => ({ readSupabaseEnv: mocks.readEnv }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/lib/monitoring", () => ({ reportError: mocks.reportError }));

import { updatePostAction } from "./actions";

const VALID = { postId: 7, title: "고친 제목입니다", body: "고친 본문은 열 글자를 넘어요 충분히" };

function setup(options: FakeSupabaseOptions = {}) {
  const fake = createFakeSupabase({
    results: {
      "board_posts.update": { data: [{ id: 7 }], error: null },
      "board_posts.select": { data: { id: 7 }, error: null },
    },
    ...options,
  });
  mocks.createClient.mockResolvedValue(fake.client);
  return fake;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.readEnv.mockReturnValue({ url: "https://x.supabase.co", publishableKey: "k".repeat(30) });
});

describe("updatePostAction", () => {
  it("제목·내용만 고치고(분류·작성자는 건드리지 않음) 상세로 이동한다", async () => {
    const fake = setup();
    await expect(updatePostAction(VALID)).rejects.toThrow("NEXT_REDIRECT:/board/7");
    const call = fake.calls[0];
    expect(call.table).toBe("board_posts");
    expect(call.op).toBe("update");
    expect(stepArg(call, "update")).toEqual({ title: VALID.title, body: VALID.body });
    expect(call.steps.filter((s) => s.method === "eq").map((s) => s.args)).toEqual([
      ["id", 7],
      ["author_id", "user-1"],
    ]);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/board");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/board/7");
  });

  it("클라이언트가 보낸 분류·작성자 값은 무시한다", async () => {
    const fake = setup();
    await expect(
      updatePostAction({ ...VALID, category: "notice", author_id: "someone-else", status: "visible" }),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(stepArg(fake.calls[0], "update")).toEqual({ title: VALID.title, body: VALID.body });
  });

  it.each([0, -1, 1.5, "7", null, undefined])("잘못된 postId(%s)는 invalid", async (postId) => {
    const fake = setup();
    expect(await updatePostAction({ ...VALID, postId })).toMatchObject({ ok: false, error: "invalid" });
    expect(fake.calls).toHaveLength(0);
  });

  it("제목·내용 검증에 실패하면 필드별 안내를 돌려주고 저장하지 않는다", async () => {
    const fake = setup();
    const result = await updatePostAction({ postId: 7, title: "a", body: "짧음" });
    expect(result).toMatchObject({ ok: false, error: "invalid" });
    expect(Object.keys(result.fieldErrors ?? {}).sort()).toEqual(["body", "title"]);
    expect(fake.calls).toHaveLength(0);
  });

  it("로그인하지 않았으면 login", async () => {
    const fake = setup({ user: null });
    expect(await updatePostAction(VALID)).toMatchObject({ ok: false, error: "login" });
    expect(fake.calls).toHaveLength(0);
  });

  it("수정된 행이 없으면(남의 글·삭제된 글) 안내하고 이동하지 않는다", async () => {
    setup({ results: { "board_posts.update": { data: [], error: null } } });
    const result = await updatePostAction(VALID);
    expect(result).toMatchObject({ ok: false, error: "failed" });
    expect(result.message).toContain("수정할 수 있는 글이 아니에요");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("저장 뒤 자동 숨김으로 안 보이게 되면 404로 보내지 않고 안내한다", async () => {
    setup({
      results: {
        "board_posts.update": { data: [{ id: 7 }], error: null },
        "board_posts.select": { data: null, error: null },
      },
    });
    const result = await updatePostAction(VALID);
    expect(result).toMatchObject({ ok: false, error: "failed" });
    expect(result.message).toContain("운영자가 확인하기 전까지는 보이지 않아요");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("링크 수 초과 같은 DB 오류를 한국어로 돌려준다", async () => {
    setup({
      results: { "board_posts.update": { data: null, error: { code: "P0001", message: "board_too_many_links" } } },
    });
    const result = await updatePostAction(VALID);
    expect(result.message).toContain("링크는 글 하나에 3개까지");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

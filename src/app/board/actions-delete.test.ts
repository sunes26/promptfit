import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeSupabase, type FakeSupabaseOptions } from "@/lib/board/fake-supabase.testing";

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

import { deleteCommentAction, deletePostAction } from "./actions";

function setup(options: FakeSupabaseOptions = {}) {
  const fake = createFakeSupabase(options);
  mocks.createClient.mockResolvedValue(fake.client);
  return fake;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.readEnv.mockReturnValue({ url: "https://x.supabase.co", publishableKey: "k".repeat(30) });
});

describe("deletePostAction", () => {
  it("delete_own_post RPC를 부르고 목록을 갱신한 뒤 /board 로 이동한다", async () => {
    const fake = setup();
    await expect(deletePostAction(7)).rejects.toThrow("NEXT_REDIRECT:/board");
    expect(fake.rpcCalls).toEqual([{ name: "delete_own_post", args: { p_post_id: 7 } }]);
    expect(fake.calls).toHaveLength(0);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/board");
    expect(mocks.redirect).toHaveBeenCalledWith("/board");
  });

  it.each([0, -1, 1.5, "3", null, undefined, Number.NaN, Number.MAX_SAFE_INTEGER + 2])(
    "잘못된 id(%s)는 invalid 이고 RPC를 부르지 않는다",
    async (id) => {
      const fake = setup();
      expect(await deletePostAction(id)).toMatchObject({ ok: false, error: "invalid" });
      expect(fake.rpcCalls).toHaveLength(0);
    },
  );

  it("로그인하지 않았으면 login 이고 RPC를 부르지 않는다", async () => {
    const fake = setup({ user: null });
    expect(await deletePostAction(7)).toMatchObject({ ok: false, error: "login" });
    expect(fake.rpcCalls).toHaveLength(0);
  });

  it("env가 없으면(시드 모드) unavailable 이고 클라이언트를 만들지 않는다", async () => {
    mocks.readEnv.mockReturnValue(null);
    expect(await deletePostAction(7)).toMatchObject({ ok: false, error: "unavailable" });
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it.each([
    ["board_login_required", "login", "로그인이 필요해요"],
    ["board_email_unconfirmed", "failed", "이메일 인증"],
    ["board_not_found", "failed", "글을 찾을 수 없어요."],
    ["board_not_owner", "failed", "내 글만 삭제할 수 있어요."],
    ["board_already_deleted", "failed", "이미 삭제된 글이에요."],
  ])("DB 오류 %s 를 한국어 문구로 돌려주고 갱신·이동하지 않는다", async (marker, code, text) => {
    setup({ rpcResult: { error: { code: "P0001", message: marker } } });
    const result = await deletePostAction(7);
    expect(result).toMatchObject({ ok: false, error: code });
    expect(result.message).toContain(text);
    expect(result.message).not.toContain("board_");
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("알 수 없는 DB 오류는 원문을 감추고 기록한다", async () => {
    setup({ rpcResult: { error: { code: "XX000", message: "boom secret" } } });
    const result = await deletePostAction(7);
    expect(result).toMatchObject({ ok: false, error: "failed" });
    expect(result.message).not.toContain("secret");
    expect(mocks.reportError).toHaveBeenCalled();
  });

  it("예상된 거절(소유자 아님 등)은 오류로 기록하지 않는다", async () => {
    setup({ rpcResult: { error: { code: "P0001", message: "board_not_owner" } } });
    await deletePostAction(7);
    expect(mocks.reportError).not.toHaveBeenCalled();
  });

  it("RPC가 던져도 failed 로 돌려준다", async () => {
    const fake = setup();
    fake.client.rpc = async () => {
      throw new Error("network");
    };
    expect(await deletePostAction(7)).toMatchObject({ ok: false, error: "failed" });
  });
});

describe("deleteCommentAction", () => {
  it("delete_own_comment RPC를 부르고 글 상세를 갱신한다", async () => {
    const fake = setup();
    expect(await deleteCommentAction(15)).toEqual({ ok: true });
    expect(fake.rpcCalls).toEqual([{ name: "delete_own_comment", args: { p_comment_id: 15 } }]);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/board/[id]", "page");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it.each([0, -3, 2.2, "9", null, undefined])("잘못된 id(%s)는 invalid", async (id) => {
    const fake = setup();
    expect(await deleteCommentAction(id)).toMatchObject({ ok: false, error: "invalid" });
    expect(fake.rpcCalls).toHaveLength(0);
  });

  it("로그인하지 않았으면 login", async () => {
    const fake = setup({ user: null });
    expect(await deleteCommentAction(15)).toMatchObject({ ok: false, error: "login" });
    expect(fake.rpcCalls).toHaveLength(0);
  });

  it("env가 없으면(시드 모드) unavailable", async () => {
    mocks.readEnv.mockReturnValue(null);
    expect(await deleteCommentAction(15)).toMatchObject({ ok: false, error: "unavailable" });
  });

  it.each([
    ["board_login_required", "login", "로그인이 필요해요"],
    ["board_email_unconfirmed", "failed", "이메일 인증"],
    ["board_not_found", "failed", "댓글을 찾을 수 없어요."],
    ["board_not_owner", "failed", "내 댓글만 삭제할 수 있어요."],
    ["board_already_deleted", "failed", "이미 삭제된 댓글이에요."],
  ])("DB 오류 %s 를 한국어 문구로 돌려준다", async (marker, code, text) => {
    setup({ rpcResult: { error: { code: "P0001", message: marker } } });
    const result = await deleteCommentAction(15);
    expect(result).toMatchObject({ ok: false, error: code });
    if (result.ok) throw new Error("실패여야 한다");
    expect(result.message).toContain(text);
    expect(result.message).not.toContain("board_");
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("알 수 없는 DB 오류는 원문을 감춘다", async () => {
    setup({ rpcResult: { error: { code: "XX000", message: "boom secret" } } });
    const result = await deleteCommentAction(15);
    expect(result).toMatchObject({ ok: false, error: "failed" });
    if (result.ok) throw new Error("실패여야 한다");
    expect(result.message).not.toContain("secret");
  });
});

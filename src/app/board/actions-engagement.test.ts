import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeSupabase, type FakeSupabaseOptions } from "@/lib/board/fake-supabase.testing";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  readEnv: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: mocks.createClient }));
vi.mock("@/lib/supabase/env", () => ({ readSupabaseEnv: mocks.readEnv }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/monitoring", () => ({ reportError: vi.fn() }));

import {
  toggleCommentLikeAction,
  togglePostLikeAction,
  togglePostScrapAction,
} from "./actions";

function setup(options: FakeSupabaseOptions = {}) {
  const fake = createFakeSupabase(options);
  mocks.createClient.mockResolvedValue(fake.client);
  return fake;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.readEnv.mockReturnValue({ url: "https://x.supabase.co", publishableKey: "k".repeat(30) });
});

const ops = (fake: ReturnType<typeof createFakeSupabase>) => fake.calls.map((c) => `${c.table}.${c.op}`);

describe("togglePostLikeAction", () => {
  it("없으면 추가해서 liked:true", async () => {
    const fake = setup({ results: { "board_post_likes.select": { data: null, error: null } } });
    expect(await togglePostLikeAction(7)).toEqual({ ok: true, liked: true });
    expect(ops(fake)).toEqual(["board_post_likes.select", "board_post_likes.insert"]);
    expect(fake.calls[1].steps[0]).toEqual({ method: "insert", args: [{ user_id: "user-1", post_id: 7 }] });
  });

  it("있으면 지워서 liked:false", async () => {
    const fake = setup({ results: { "board_post_likes.select": { data: { post_id: 7 }, error: null } } });
    expect(await togglePostLikeAction(7)).toEqual({ ok: true, liked: false });
    expect(ops(fake)).toEqual(["board_post_likes.select", "board_post_likes.delete"]);
  });

  it("동시에 눌러 23505가 나면 이미 켜진 것으로 본다", async () => {
    setup({ results: { "board_post_likes.insert": { error: { code: "23505", message: "dup" } } } });
    expect(await togglePostLikeAction(7)).toEqual({ ok: true, liked: true });
  });

  it("조회·삭제 DB 오류는 한국어 실패", async () => {
    setup({ results: { "board_post_likes.select": { data: null, error: { code: "XX", message: "secret" } } } });
    const result = await togglePostLikeAction(7);
    expect(result).toMatchObject({ ok: false, error: "failed" });
    expect(result).toHaveProperty("message", expect.not.stringContaining("secret"));
    setup({
      results: {
        "board_post_likes.select": { data: { post_id: 7 }, error: null },
        "board_post_likes.delete": { error: { code: "XX", message: "x" } },
      },
    });
    expect(await togglePostLikeAction(7)).toMatchObject({ ok: false, error: "failed" });
  });

  it("RLS 거부(이메일 미인증)는 안내 문구", async () => {
    setup({ results: { "board_post_likes.insert": { error: { code: "42501", message: "row-level security" } } } });
    expect(await togglePostLikeAction(7)).toHaveProperty("message", expect.stringContaining("이메일 인증"));
  });

  it("비로그인은 login, 잘못된 id는 invalid, env 없음은 unavailable", async () => {
    setup({ user: null });
    expect(await togglePostLikeAction(7)).toMatchObject({ error: "login" });
    expect(await togglePostLikeAction("7")).toMatchObject({ error: "invalid" });
    mocks.readEnv.mockReturnValue(null);
    expect(await togglePostLikeAction(7)).toMatchObject({ error: "unavailable" });
  });

  it("로그인 확인 중 예외가 나도 던지지 않는다", async () => {
    setup({ authThrows: true });
    expect(await togglePostLikeAction(7)).toMatchObject({ ok: false, error: "failed" });
  });
});

describe("togglePostScrapAction", () => {
  it("스크랩 테이블을 켜고 끈다", async () => {
    const fake = setup({ results: { "board_scraps.select": [{ data: null }, { data: { post_id: 3 } }] } });
    expect(await togglePostScrapAction(3)).toEqual({ ok: true, scrapped: true });
    expect(await togglePostScrapAction(3)).toEqual({ ok: true, scrapped: false });
    expect(ops(fake)).toEqual([
      "board_scraps.select",
      "board_scraps.insert",
      "board_scraps.select",
      "board_scraps.delete",
    ]);
  });

  it("비로그인·env 없음", async () => {
    setup({ user: null });
    expect(await togglePostScrapAction(3)).toMatchObject({ error: "login" });
    mocks.readEnv.mockReturnValue(null);
    expect(await togglePostScrapAction(3)).toMatchObject({ error: "unavailable" });
  });
});

describe("toggleCommentLikeAction", () => {
  it("댓글 추천 테이블에서 comment_id로 켜고 끈다", async () => {
    const fake = setup({ results: { "board_comment_likes.select": [{ data: null }, { data: { comment_id: 9 } }] } });
    expect(await toggleCommentLikeAction(9)).toEqual({ ok: true, liked: true });
    expect(fake.calls[1].steps[0]).toEqual({ method: "insert", args: [{ user_id: "user-1", comment_id: 9 }] });
    expect(await toggleCommentLikeAction(9)).toEqual({ ok: true, liked: false });
  });

  it("비로그인·잘못된 id", async () => {
    setup({ user: null });
    expect(await toggleCommentLikeAction(9)).toMatchObject({ error: "login" });
    expect(await toggleCommentLikeAction(0)).toMatchObject({ error: "invalid" });
  });
});

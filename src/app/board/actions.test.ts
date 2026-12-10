import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeSupabase, stepArg, type FakeSupabaseOptions } from "@/lib/board/fake-supabase.testing";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  readEnv: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
  revalidatePath: vi.fn(),
  scheduleCommentNotification: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: mocks.createClient }));
vi.mock("@/lib/supabase/env", () => ({ readSupabaseEnv: mocks.readEnv }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/lib/monitoring", () => ({ reportError: vi.fn() }));
vi.mock("@/lib/email/comment-hook", () => ({ scheduleCommentNotification: mocks.scheduleCommentNotification }));

import { createCommentAction, createPostAction, reportAction } from "./actions";

function setup(options: FakeSupabaseOptions = {}) {
  const fake = createFakeSupabase(options);
  mocks.createClient.mockResolvedValue(fake.client);
  return fake;
}

const validPost = { category: "question", title: "  제목입니다  ", body: "본문은 열 글자를 넘겨요 충분히" };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.readEnv.mockReturnValue({ url: "https://x.supabase.co", publishableKey: "k".repeat(30) });
});

describe("createPostAction", () => {
  it("성공하면 새 글 주소로 redirect 하고, 작성자는 서버가 getUser()로 채운다", async () => {
    const fake = setup({ user: { id: "u-9" }, results: { "board_posts.insert": { data: { id: 42 }, error: null }, "board_posts.select": { data: { id: 42 }, error: null } },});
    await expect(createPostAction({ ...validPost, author_id: "attacker" })).rejects.toThrow("NEXT_REDIRECT:/board/42");
    expect(mocks.redirect).toHaveBeenCalledWith("/board/42");
    expect(stepArg(fake.calls[0], "insert")).toEqual({
      author_id: "u-9",
      category: "question",
      title: "제목입니다",
      body: "본문은 열 글자를 넘겨요 충분히",
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/board");
  });

  it("입력이 틀리면 필드 오류를 돌려주고 DB는 건드리지 않는다", async () => {
    const fake = setup();
    const result = await createPostAction({ category: "", title: "a", body: "짧음" });
    expect(result).toMatchObject({ ok: false, error: "invalid" });
    expect(result.fieldErrors).toMatchObject({ category: expect.any(String), title: expect.any(String), body: expect.any(String) });
    expect(fake.calls).toHaveLength(0);
  });

  it("객체가 아닌 입력도 던지지 않고 거부한다", async () => {
    setup();
    expect(await createPostAction(null)).toMatchObject({ ok: false, error: "invalid" });
    expect(await createPostAction("글")).toMatchObject({ ok: false, error: "invalid" });
  });

  it("공지 분류는 서버에서도 거부한다", async () => {
    setup();
    expect(await createPostAction({ ...validPost, category: "notice" })).toMatchObject({ ok: false, error: "invalid" });
  });

  it("로그인하지 않았으면 login", async () => {
    const fake = setup({ user: null });
    expect(await createPostAction(validPost)).toMatchObject({ ok: false, error: "login" });
    expect(fake.calls).toHaveLength(0);
  });

  it("env가 없으면 unavailable (던지지 않는다)", async () => {
    mocks.readEnv.mockReturnValue(null);
    expect(await createPostAction(validPost)).toMatchObject({ ok: false, error: "unavailable" });
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("RLS 거부는 이메일 인증 안내로 바뀐다", async () => {
    setup({ results: { "board_posts.insert": { data: null, error: { code: "42501", message: "new row violates row-level security policy" } } } });
    const result = await createPostAction(validPost);
    expect(result).toMatchObject({ ok: false, error: "failed" });
    expect(result.message).toContain("이메일 인증");
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("속도 제한 오류의 원문은 숨기고 한국어 안내를 준다", async () => {
    setup({ results: { "board_posts.insert": { data: null, error: { code: "P0001", message: "board_rate_limit_post" } } } });
    const result = await createPostAction(validPost);
    expect(result.message).toContain("5분에 3개");
    expect(result.message).not.toContain("board_rate_limit_post");
  });

  it("클라이언트 생성이 던져도 failed로 돌려준다", async () => {
    mocks.createClient.mockRejectedValue(new Error("boom"));
    expect(await createPostAction(validPost)).toMatchObject({ ok: false, error: "failed" });
  });

  it("insert 결과에 id가 없으면 failed", async () => {
    setup({ results: { "board_posts.insert": { data: null, error: null } } });
    expect(await createPostAction(validPost)).toMatchObject({ ok: false, error: "failed" });
  });
});

describe("createCommentAction", () => {
  it("성공하면 글 경로를 revalidate 한다 (본문 trim, parent 없으면 null)", async () => {
    const fake = setup({ user: { id: "u-1" } });
    expect(await createCommentAction({ postId: 7, body: "  좋은 글이에요  " })).toEqual({ ok: true });
    expect(stepArg(fake.calls[0], "insert")).toEqual({
      post_id: 7,
      author_id: "u-1",
      parent_id: null,
      body: "좋은 글이에요",
    });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/board/7");
    expect(mocks.scheduleCommentNotification).toHaveBeenCalledWith(7, "u-1");
  });

  it("답글이면 parent_id를 싣는다", async () => {
    const fake = setup();
    await createCommentAction({ postId: 7, parentId: 3, body: "답글" });
    expect(stepArg(fake.calls[0], "insert")).toMatchObject({ parent_id: 3 });
  });

  it("빈 본문·2000자 초과·잘못된 id는 invalid", async () => {
    const fake = setup();
    expect(await createCommentAction({ postId: 7, body: "   " })).toMatchObject({ ok: false, error: "invalid" });
    expect(await createCommentAction({ postId: 7, body: "가".repeat(2001) })).toMatchObject({ ok: false, error: "invalid" });
    expect(await createCommentAction({ postId: -1, body: "x" })).toMatchObject({ ok: false, error: "invalid" });
    expect(fake.calls).toHaveLength(0);
  });

  it("로그인 안 했으면 login, env 없으면 unavailable", async () => {
    setup({ user: null });
    expect(await createCommentAction({ postId: 7, body: "x" })).toMatchObject({ ok: false, error: "login" });
    mocks.readEnv.mockReturnValue(null);
    expect(await createCommentAction({ postId: 7, body: "x" })).toMatchObject({ ok: false, error: "unavailable" });
  });

  it("DB 오류는 한국어 메시지이고 revalidate 하지 않는다", async () => {
    setup({ results: { "board_comments.insert": { error: { code: "P0001", message: "board_rate_limit_comment" } } } });
    const result = await createCommentAction({ postId: 7, body: "x" });
    expect(result).toMatchObject({ ok: false, error: "failed" });
    expect(result).toHaveProperty("message", expect.stringContaining("1분"));
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(mocks.scheduleCommentNotification).not.toHaveBeenCalled();
  });
});

describe("reportAction", () => {
  const base = { targetType: "comment", targetId: 5, reason: "spam" };

  it("신고를 넣는다 (reporter는 서버가 채우고 빈 detail은 null)", async () => {
    const fake = setup({ user: { id: "u-2" } });
    expect(await reportAction({ ...base, detail: "   " })).toEqual({ ok: true });
    expect(stepArg(fake.calls[0], "insert")).toEqual({
      reporter_id: "u-2",
      target_type: "comment",
      target_id: 5,
      reason: "spam",
      detail: null,
    });
  });

  it("detail은 300자까지", async () => {
    setup();
    expect(await reportAction({ ...base, reason: "other", detail: "가".repeat(301) })).toMatchObject({ ok: false, error: "invalid" });
  });

  it("중복 신고(23505)는 '이미 신고한 글이에요'", async () => {
    setup({ results: { "board_reports.insert": { error: { code: "23505", message: "duplicate key value" } } } });
    const result = await reportAction({ targetType: "post", targetId: 1, reason: "abuse" });
    expect(result).toEqual({ ok: false, error: "failed", message: "이미 신고한 글이에요." });
  });

  it("신고 제한 오류는 안내 문구", async () => {
    setup({ results: { "board_reports.insert": { error: { code: "P0001", message: "board_rate_limit_report" } } } });
    expect(await reportAction(base)).toHaveProperty("message", expect.stringContaining("1시간"));
  });

  it("로그인 안 했으면 login, env 없으면 unavailable", async () => {
    setup({ user: null });
    expect(await reportAction(base)).toMatchObject({ error: "login" });
    mocks.readEnv.mockReturnValue(null);
    expect(await reportAction(base)).toMatchObject({ error: "unavailable" });
  });
});

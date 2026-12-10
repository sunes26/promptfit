import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PAGE_SIZE, UNANSWERED_MAX_COMMENTS } from "../constants";
import { ANONYMOUS_VIEWER } from "../viewer";
import {
  createFakeClient,
  opArgs,
  opsNamed,
  type FakeCall,
  type FakeClientOptions,
  type FakeResult,
} from "./fake-client";
import type { CommentRowWithAuthor, PostRowWithAuthor } from "./mappers";
import { createSupabaseBoardRepository } from "./supabase";

const NOW = Date.parse("2026-12-09T03:00:00Z");

const postRow = (id: number, over: Partial<PostRowWithAuthor> = {}): PostRowWithAuthor => ({
  id,
  author_id: "user-a",
  category: "question",
  title: `글 ${id}`,
  body: "본문입니다.\n둘째 줄",
  prompt_block: null,
  pinned: false,
  views: 10,
  likes_count: 1,
  comment_count: 0,
  status: "visible",
  created_at: "2026-12-09T00:41:00+00:00",
  updated_at: "2026-12-09T00:41:00+00:00",
  edited_at: null,
  author: { nickname: "하늘" },
  ...over,
});

const commentRow = (id: number, over: Partial<CommentRowWithAuthor> = {}): CommentRowWithAuthor => ({
  id,
  post_id: 5,
  author_id: "user-b",
  parent_id: null,
  body: "댓글",
  likes_count: 0,
  status: "visible",
  created_at: "2026-12-09T01:00:00+00:00",
  author: { nickname: "바다" },
  ...over,
});

function setup(resolve: (call: FakeCall) => FakeResult, extra: Omit<FakeClientOptions, "resolve"> = {}) {
  const fake = createFakeClient({ resolve, ...extra });
  const repo = createSupabaseBoardRepository(async () => fake.client as unknown as SupabaseClient, {
    now: () => NOW,
  });
  return { repo, calls: fake.calls };
}

const isHeadCount = (call: FakeCall) =>
  opArgs(call, "select")?.[1] !== undefined &&
  (opArgs(call, "select")?.[1] as { head?: boolean }).head === true;

afterEach(() => vi.restoreAllMocks());

describe("queryPosts", () => {
  const latestQuery = { category: "all", sort: "latest", page: 1 } as const;

  it("최신순: created_at, id 내림차순으로 정렬하고 공지를 목록에서 뺀다", async () => {
    const { repo, calls } = setup((call) => {
      if (isHeadCount(call)) return { count: 30 };
      if (opsNamed(call, "eq").some((a) => a[0] === "category" && a[1] === "notice")) {
        return { data: [postRow(100, { category: "notice" })] };
      }
      return { data: [postRow(2), postRow(1)] };
    });
    const result = await repo.queryPosts(latestQuery);

    const listCall = calls.find((c) => opsNamed(c, "range").length > 0)!;
    expect(opsNamed(listCall, "order")).toEqual([
      ["created_at", { ascending: false }],
      ["id", { ascending: false }],
    ]);
    expect(opsNamed(listCall, "neq")).toContainEqual(["category", "notice"]);
    expect(opsNamed(listCall, "range")).toEqual([[0, PAGE_SIZE - 1]]);
    expect(result.posts.map((p) => p.id)).toEqual([2, 1]);
    expect(result.notices.map((p) => p.id)).toEqual([100]);
    expect(result.total).toBe(30);
    expect(result.pageCount).toBe(Math.ceil(30 / PAGE_SIZE));
    expect(result.page).toBe(1);
    expect(result.hasMore).toBe(true);
  });

  it("인기순: 추천, 조회, 최신 순으로 정렬한다", async () => {
    const { repo, calls } = setup(() => ({ data: [], count: 5 }));
    await repo.queryPosts({ category: "all", sort: "popular", page: 1 });
    const listCall = calls.find((c) => opsNamed(c, "range").length > 0)!;
    expect(opsNamed(listCall, "order").slice(0, 3)).toEqual([
      ["likes_count", { ascending: false }],
      ["views", { ascending: false }],
      ["created_at", { ascending: false }],
    ]);
  });

  it("댓글순: 댓글 수, 최신 순으로 정렬한다", async () => {
    const { repo, calls } = setup(() => ({ data: [], count: 5 }));
    await repo.queryPosts({ category: "all", sort: "comments", page: 1 });
    const listCall = calls.find((c) => opsNamed(c, "range").length > 0)!;
    expect(opsNamed(listCall, "order").slice(0, 2)).toEqual([
      ["comment_count", { ascending: false }],
      ["created_at", { ascending: false }],
    ]);
  });

  it("분류를 고르면 그 분류만 묻고 공지는 담지 않는다", async () => {
    const { repo, calls } = setup((call) => (isHeadCount(call) ? { count: 5 } : { data: [postRow(1)] }));
    const result = await repo.queryPosts({ category: "tips", sort: "latest", page: 1 });
    expect(result.notices).toEqual([]);
    expect(calls.every((c) => !opsNamed(c, "eq").some((a) => a[1] === "notice"))).toBe(true);
    expect(calls.some((c) => opsNamed(c, "eq").some((a) => a[0] === "category" && a[1] === "tips"))).toBe(
      true,
    );
  });

  it("2페이지부터는 공지를 담지 않고 range가 이동한다", async () => {
    const { repo, calls } = setup((call) => (isHeadCount(call) ? { count: 40 } : { data: [postRow(1)] }));
    const result = await repo.queryPosts({ category: "all", sort: "latest", page: 2 });
    expect(result.notices).toEqual([]);
    const listCall = calls.find((c) => opsNamed(c, "range").length > 0)!;
    expect(opsNamed(listCall, "range")).toEqual([[PAGE_SIZE, PAGE_SIZE * 2 - 1]]);
    expect(result.page).toBe(2);
  });

  it("page가 pageCount를 넘으면 마지막 페이지로 보정한다", async () => {
    const { repo, calls } = setup((call) => (isHeadCount(call) ? { count: 20 } : { data: [postRow(1)] }));
    const result = await repo.queryPosts({ category: "question", sort: "latest", page: 99 });
    expect(result.pageCount).toBe(2);
    expect(result.page).toBe(2);
    expect(result.hasMore).toBe(false);
    const listCall = calls.find((c) => opsNamed(c, "range").length > 0)!;
    expect(opsNamed(listCall, "range")).toEqual([[PAGE_SIZE, PAGE_SIZE * 2 - 1]]);
  });

  it("글이 하나도 없으면 1페이지, pageCount 1", async () => {
    const { repo } = setup(() => ({ data: [], count: 0 }));
    const result = await repo.queryPosts({ category: "question", sort: "latest", page: 5 });
    expect(result).toMatchObject({ total: 0, page: 1, pageCount: 1, hasMore: false, posts: [], notices: [] });
  });

  it("오류가 나면 로그를 남기고 일반 오류를 던진다(내부 메시지 비노출)", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { repo } = setup(() => ({ error: { message: "relation secret_table missing" } }));
    const error = (await repo.queryPosts(latestQuery).catch((e: unknown) => e)) as Error;
    expect(error.message).toBe("게시글 목록을 불러오지 못했어요");
    expect(error.message).not.toContain("secret_table");
    expect(spy).toHaveBeenCalled();
  });
});

describe("queryPosts 검색(q)", () => {
  const isCount = (call: FakeCall) => {
    const rpc = opArgs(call, "rpc");
    return (rpc?.[1] as { head?: boolean } | undefined)?.head === true;
  };

  it("검색 RPC로 세고 가져오며, 공지는 위에 고정하지 않는다", async () => {
    const { repo, calls } = setup((call) => {
      if (call.kind !== "rpc" || call.name !== "board_search_posts")
        throw new Error(`unexpected ${call.name}`);
      return isCount(call) ? { count: 2 } : { data: [postRow(3), postRow(1)] };
    });
    const result = await repo.queryPosts({ category: "all", sort: "latest", page: 1, q: "프롬프트 표" });
    expect(result.notices).toEqual([]);
    expect(result.posts.map((p) => p.id)).toEqual([3, 1]);
    expect(result.total).toBe(2);
    for (const call of calls) expect(opArgs(call, "rpc")?.[0]).toEqual({ p_query: "프롬프트 표" });
    const page = calls.find((call) => !isCount(call))!;
    expect(opArgs(page, "select")?.[0]).toContain("author:profiles");
    expect(opsNamed(page, "order")[0]).toEqual(["created_at", { ascending: false }]);
    expect(opArgs(page, "range")).toEqual([0, PAGE_SIZE - 1]);
    expect(calls.some((call) => call.kind === "from")).toBe(false);
  });

  it("분류를 고르면 검색 결과에서 그 분류만 센다", async () => {
    const { calls, repo } = setup((call) => (isCount(call) ? { count: 0 } : { data: [] }));
    const result = await repo.queryPosts({ category: "tips", sort: "popular", page: 3, q: "엑셀" });
    expect(result).toMatchObject({ total: 0, page: 1, pageCount: 1, posts: [] });
    expect(calls).toHaveLength(1);
    expect(opArgs(calls[0], "eq")).toEqual(["category", "tips"]);
  });

  it("검색이 실패하면 일반 오류를 던진다", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { repo } = setup(() => ({ error: { message: "boom" } }));
    await expect(repo.queryPosts({ category: "all", sort: "latest", page: 1, q: "x" })).rejects.toThrow(
      "게시글 목록을 불러오지 못했어요",
    );
    spy.mockRestore();
  });
});

describe("getCategoryCounts", () => {
  it("rpc 결과로 채우고 없는 분류는 0, all은 합계", async () => {
    const { repo, calls } = setup(() => ({
      data: [
        { category: "question", total: 4 },
        { category: "tips", total: "3" },
        { category: "notice", total: 9 },
        { category: "unknown", total: 7 },
      ],
    }));
    expect(await repo.getCategoryCounts()).toEqual({
      all: 7,
      question: 4,
      prompt: 0,
      tips: 3,
      showcase: 0,
      chat: 0,
    });
    expect(calls[0]).toMatchObject({ kind: "rpc", name: "board_category_counts" });
  });
});

describe("getCategoryCounts 실패", () => {
  it("rpc가 실패하면 던지지 않고 0으로 채운다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { repo } = setup(() => ({ error: { message: "boom" } }));
    expect(await repo.getCategoryCounts()).toEqual({
      all: 0,
      question: 0,
      prompt: 0,
      tips: 0,
      showcase: 0,
      chat: 0,
    });
  });
});

describe("getPost", () => {
  it("글과 댓글을 오래된 순으로 가져와 매핑한다", async () => {
    const { repo, calls } = setup((call) =>
      call.name === "board_posts"
        ? { data: postRow(5, { author_id: "user-a", comment_count: 2 }) }
        : { data: [commentRow(1), commentRow(2, { author_id: "user-a", parent_id: 1 })] },
    );
    const post = await repo.getPost(5);
    expect(post?.id).toBe(5);
    expect(post?.comments.map((c) => [c.id, c.isPostAuthor, c.replyTo])).toEqual([
      [1, false, undefined],
      [2, true, 1],
    ]);
    const commentCall = calls.find((c) => c.name === "board_comments")!;
    expect(opsNamed(commentCall, "order")).toEqual([
      ["created_at", { ascending: true }],
      ["id", { ascending: true }],
    ]);
    expect(opsNamed(commentCall, "eq")).toContainEqual(["post_id", 5]);
  });

  it("없는 글은 undefined", async () => {
    const { repo } = setup((call) => (call.name === "board_posts" ? { data: null } : { data: [] }));
    expect(await repo.getPost(404)).toBeUndefined();
  });

  it("조회가 실패하면 없는 글(undefined)로 굳히지 않고 던진다", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { repo } = setup(() => ({ error: { message: "boom" } }));
    await expect(repo.getPost(5)).rejects.toThrow("게시글을 불러오지 못했어요");
    expect(spy).toHaveBeenCalled();
  });

  it("댓글만 실패하면 글은 보여 주고 댓글은 비운다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { repo } = setup((call) =>
      call.name === "board_posts" ? { data: postRow(5) } : { error: { message: "x" } },
    );
    const post = await repo.getPost(5);
    expect(post?.id).toBe(5);
    expect(post?.comments).toEqual([]);
  });
});

describe("getAdjacentPosts", () => {
  it("공지를 제외하고 prev=더 최신, next=더 오래된 글을 가져온다", async () => {
    const { repo, calls } = setup((call) => {
      const ops = opsNamed(call, "or");
      if (ops.length === 0) return { data: { created_at: "2026-12-09T00:41:00+00:00" } };
      return String(ops[0]![0]).includes(".gt.") ? { data: [postRow(8)] } : { data: [postRow(3)] };
    });
    const { prev, next } = await repo.getAdjacentPosts(5);
    expect(prev?.id).toBe(8);
    expect(next?.id).toBe(3);
    const orCalls = calls.filter((c) => opsNamed(c, "or").length > 0);
    expect(orCalls).toHaveLength(2);
    const prevCall = orCalls.find((c) => String(opsNamed(c, "or")[0]![0]).includes(".gt."))!;
    expect(opsNamed(prevCall, "order")[0]).toEqual(["created_at", { ascending: true }]);
    expect(opsNamed(prevCall, "neq")).toContainEqual(["category", "notice"]);
    expect(String(opsNamed(prevCall, "or")[0]![0])).toContain("id.gt.5");
  });

  it("기준 글이 없거나 공지면 빈 객체", async () => {
    const { repo } = setup(() => ({ data: null }));
    expect(await repo.getAdjacentPosts(999)).toEqual({});
  });

  it("한쪽 끝이면 그쪽 키가 없다", async () => {
    const { repo } = setup((call) => {
      const ops = opsNamed(call, "or");
      if (ops.length === 0) return { data: { created_at: "2026-12-09T00:41:00+00:00" } };
      return String(ops[0]![0]).includes(".gt.") ? { data: [] } : { data: [postRow(3)] };
    });
    const result = await repo.getAdjacentPosts(5);
    expect(result.prev).toBeUndefined();
    expect(result.next?.id).toBe(3);
    expect("prev" in result).toBe(false);
  });
});

describe("getPopularThisWeek / getUnansweredQuestions", () => {
  it("최근 7일 글을 조회수 내림차순으로 limit만큼", async () => {
    const { repo, calls } = setup(() => ({ data: [postRow(1), postRow(2)] }));
    const posts = await repo.getPopularThisWeek(2);
    expect(posts).toHaveLength(2);
    expect(opsNamed(calls[0]!, "gte")).toEqual([
      ["created_at", new Date(NOW - 7 * 86_400_000).toISOString()],
    ]);
    expect(opsNamed(calls[0]!, "order")[0]).toEqual(["views", { ascending: false }]);
    expect(opsNamed(calls[0]!, "limit")).toEqual([[2]]);
    expect(opsNamed(calls[0]!, "neq")).toContainEqual(["category", "notice"]);
  });

  it("답변을 기다리는 질문은 댓글 수 기준·최신순", async () => {
    const { repo, calls } = setup(() => ({ data: [postRow(1)] }));
    await repo.getUnansweredQuestions(3);
    expect(opsNamed(calls[0]!, "eq")).toContainEqual(["category", "question"]);
    expect(opsNamed(calls[0]!, "lte")).toEqual([["comment_count", UNANSWERED_MAX_COMMENTS]]);
    expect(opsNamed(calls[0]!, "order")[0]).toEqual(["created_at", { ascending: false }]);
    expect(opsNamed(calls[0]!, "limit")).toEqual([[3]]);
  });

  it("오류면 빈 배열(로그만)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { repo } = setup(() => ({ error: { message: "x" } }));
    expect(await repo.getPopularThisWeek()).toEqual([]);
    expect(await repo.getUnansweredQuestions()).toEqual([]);
  });
});

describe("getViewerState", () => {
  it("로그인하지 않았으면 DB를 묻지 않고 ANONYMOUS_VIEWER", async () => {
    const { repo, calls } = setup(() => ({ data: [] }), { user: null });
    expect(await repo.getViewerState(5)).toBe(ANONYMOUS_VIEWER);
    expect(calls).toHaveLength(0);
  });

  it("인증 조회가 실패해도 비로그인으로 본다", async () => {
    const { repo } = setup(() => ({ data: [] }), { user: null, authError: { message: "jwt" } });
    expect(await repo.getViewerState(5)).toBe(ANONYMOUS_VIEWER);
  });

  it("로그인했으면 내 추천·스크랩·댓글 추천을 채운다", async () => {
    const { repo, calls } = setup(
      (call) => {
        if (call.name === "board_post_likes") return { data: { post_id: 5 } };
        if (call.name === "board_scraps") return { data: null };
        return { data: [{ comment_id: 11 }, { comment_id: 12 }] };
      },
      { user: { id: "me" } },
    );
    expect(await repo.getViewerState(5)).toEqual({
      loggedIn: true,
      userId: "me",
      postLiked: true,
      postScrapped: false,
      likedCommentIds: [11, 12],
    });
    expect(calls.every((c) => opsNamed(c, "eq").some((a) => a[0] === "user_id" && a[1] === "me"))).toBe(true);
  });

  it("조회가 실패하면 로그인 상태만 유지하고 나머지는 비운다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { repo } = setup(() => ({ error: { message: "x" } }), { user: { id: "me" } });
    expect(await repo.getViewerState(5)).toEqual({
      loggedIn: true,
      userId: "me",
      postLiked: false,
      postScrapped: false,
      likedCommentIds: [],
    });
  });
});

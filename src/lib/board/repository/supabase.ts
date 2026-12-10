import type { SupabaseClient } from "@supabase/supabase-js";
import { PAGE_SIZE, POPULAR_WINDOW_DAYS, UNANSWERED_MAX_COMMENTS } from "../constants";
import type { BoardListResult } from "../query";
import type { BoardCategoryId, BoardPost, BoardSort } from "../schema";
import { boardCategoryIdSchema } from "../schema";
import type { BoardListQuery } from "../search-params";
import { ANONYMOUS_VIEWER, type ViewerState } from "../viewer";
import { logBoardRepositoryError } from "./log";
import { mapPostRow, mapPostRows, type CommentRowWithAuthor, type PostRowWithAuthor } from "./mappers";
import type { BoardRepository } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
const POST_COLUMNS =
  "id, author_id, category, title, body, prompt_block, views, likes_count, comment_count, status, pinned, created_at, updated_at, edited_at";
const POST_SELECT = `${POST_COLUMNS}, author:profiles!author_id(nickname, is_staff)`;
const COMMENT_SELECT =
  "id, post_id, author_id, parent_id, body, likes_count, status, created_at, author:profiles!author_id(nickname, is_staff)";
const LIST_ERROR_MESSAGE = "게시글 목록을 불러오지 못했어요";
const POST_ERROR_MESSAGE = "게시글을 불러오지 못했어요";

type CategoryCounts = Record<BoardCategoryId | "all", number>;

export type ClientProvider = () => Promise<SupabaseClient>;

export interface SupabaseBoardRepositoryOptions {
  /** 현재 시각(ms). 테스트에서 고정한다. */
  readonly now?: () => number;
}

const DESC = { ascending: false } as const;
const ASC = { ascending: true } as const;

function asRows<T>(data: unknown): T[] {
  return Array.isArray(data) ? (data as T[]) : [];
}

/** 보이는 글 중 공지를 뺀 기본 조회. */
function visiblePosts(client: SupabaseClient) {
  return client.from("board_posts").select(POST_SELECT).eq("status", "visible");
}

function applySort<Q extends { order: (column: string, options: { ascending: boolean }) => Q }>(
  query: Q,
  sort: BoardSort,
): Q {
  switch (sort) {
    case "popular":
      return query
        .order("likes_count", DESC)
        .order("views", DESC)
        .order("created_at", DESC)
        .order("id", DESC);
    case "comments":
      return query.order("comment_count", DESC).order("created_at", DESC).order("id", DESC);
    default:
      return query.order("created_at", DESC).order("id", DESC);
  }
}

async function countRegular(client: SupabaseClient, category: BoardListQuery["category"]) {
  let query = client
    .from("board_posts")
    .select("id", { count: "exact", head: true })
    .eq("status", "visible")
    .neq("category", "notice");
  if (category !== "all") query = query.eq("category", category);
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

async function fetchRegularPage(client: SupabaseClient, q: BoardListQuery, page: number) {
  const from = (page - 1) * PAGE_SIZE;
  let query = visiblePosts(client).neq("category", "notice");
  if (q.category !== "all") query = query.eq("category", q.category);
  const { data, error } = await applySort(query, q.sort).range(from, from + PAGE_SIZE - 1);
  if (error) throw error;
  return mapPostRows(asRows<PostRowWithAuthor>(data));
}

/** 검색 RPC(0033). security invoker라 board_posts RLS가 그대로 걸린다. */
const SEARCH_RPC = "board_search_posts";

async function countSearch(client: SupabaseClient, q: string, category: BoardListQuery["category"]) {
  let query = client.rpc(SEARCH_RPC, { p_query: q }, { count: "exact", head: true });
  if (category !== "all") query = query.eq("category", category);
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

async function fetchSearchPage(client: SupabaseClient, q: BoardListQuery & { q: string }, page: number) {
  const from = (page - 1) * PAGE_SIZE;
  let query = client.rpc(SEARCH_RPC, { p_query: q.q }).select(POST_SELECT);
  if (q.category !== "all") query = query.eq("category", q.category);
  const { data, error } = await applySort(query, q.sort).range(from, from + PAGE_SIZE - 1);
  if (error) throw error;
  return mapPostRows(asRows<PostRowWithAuthor>(data));
}

/** 검색 결과. 공지도 일반 글과 섞어 같은 정렬로 보여 주고 위에 고정하지 않는다. */
async function querySearch(
  client: SupabaseClient,
  q: BoardListQuery & { q: string },
): Promise<BoardListResult> {
  const total = await countSearch(client, q.q, q.category);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.trunc(q.page) || 1), pageCount);
  const posts = total === 0 ? [] : await fetchSearchPage(client, q, page);
  return { notices: [], posts, total, page, pageCount, hasMore: page < pageCount };
}

async function fetchNotices(client: SupabaseClient) {
  const { data, error } = await visiblePosts(client).eq("category", "notice").order("id", ASC);
  if (error) throw error;
  return mapPostRows(asRows<PostRowWithAuthor>(data));
}

/** 같은 시각이면 id로 가른다. 값에 +, : 가 있어 따옴표로 감싼다. */
function neighborFilter(createdAt: string, id: number, direction: "newer" | "older"): string {
  const [op, idOp] = direction === "newer" ? ["gt", "gt"] : ["lt", "lt"];
  return `created_at.${op}."${createdAt}",and(created_at.eq."${createdAt}",id.${idOp}.${id})`;
}

async function fetchNeighbor(
  client: SupabaseClient,
  createdAt: string,
  id: number,
  direction: "newer" | "older",
): Promise<BoardPost | undefined> {
  const { data, error } = await visiblePosts(client)
    .neq("category", "notice")
    .or(neighborFilter(createdAt, id, direction))
    .order("created_at", direction === "newer" ? ASC : DESC)
    .order("id", direction === "newer" ? ASC : DESC)
    .limit(1);
  if (error) throw error;
  const row = asRows<PostRowWithAuthor>(data)[0];
  return row ? mapPostRow(row) : undefined;
}

function toCategoryCounts(rows: readonly { category: string; total: number | string }[]) {
  const counts: CategoryCounts = { all: 0, question: 0, prompt: 0, tips: 0, showcase: 0, chat: 0 };
  const next = { ...counts };
  for (const row of rows) {
    const parsed = boardCategoryIdSchema.safeParse(row.category);
    const total = Number(row.total);
    if (parsed.success && Number.isFinite(total)) {
      next[parsed.data] = total;
      next.all += total;
    }
  }
  return next;
}

async function fetchViewerState(client: SupabaseClient, userId: string, postId: number) {
  const [liked, scrapped, commentLikes] = await Promise.all([
    client
      .from("board_post_likes")
      .select("post_id")
      .eq("user_id", userId)
      .eq("post_id", postId)
      .maybeSingle(),
    client.from("board_scraps").select("post_id").eq("user_id", userId).eq("post_id", postId).maybeSingle(),
    client
      .from("board_comment_likes")
      .select("comment_id, board_comments!inner(post_id)")
      .eq("user_id", userId)
      .eq("board_comments.post_id", postId),
  ]);
  const failure = liked.error ?? scrapped.error ?? commentLikes.error;
  if (failure) throw failure;
  return {
    loggedIn: true,
    userId,
    postLiked: liked.data != null,
    postScrapped: scrapped.data != null,
    likedCommentIds: asRows<{ comment_id: number }>(commentLikes.data).map((row) => row.comment_id),
  } satisfies ViewerState;
}

async function degrade<T>(operation: string, fallback: T, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    logBoardRepositoryError(operation, error);
    return fallback;
  }
}

export function createSupabaseBoardRepository(
  getClient: ClientProvider,
  options: SupabaseBoardRepositoryOptions = {},
): BoardRepository {
  const now = options.now ?? Date.now;

  return {
    kind: "supabase",

    async queryPosts(q): Promise<BoardListResult> {
      try {
        const client = await getClient();
        if (q.q !== undefined) return await querySearch(client, { ...q, q: q.q });
        const total = await countRegular(client, q.category);
        const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
        const page = Math.min(Math.max(1, Math.trunc(q.page) || 1), pageCount);
        const withNotices = q.category === "all" && page === 1;
        const [posts, notices] = await Promise.all([
          total === 0 ? Promise.resolve([]) : fetchRegularPage(client, q, page),
          withNotices ? fetchNotices(client) : Promise.resolve([]),
        ]);
        return { notices, posts, total, page, pageCount, hasMore: page < pageCount };
      } catch (error) {
        logBoardRepositoryError("queryPosts", error);
        throw new Error(LIST_ERROR_MESSAGE);
      }
    },

    // 분류별 글 수는 탭 옆 숫자일 뿐이라 실패해도 0으로 그리고 목록은 보여 준다.
    getCategoryCounts: () =>
      degrade<CategoryCounts>("getCategoryCounts", toCategoryCounts([]), async () => {
        const client = await getClient();
        const { data, error } = await client.rpc("board_category_counts");
        if (error) throw error;
        return toCategoryCounts(asRows(data));
      }),

    // '없는 글'(undefined)과 '조회 실패'를 구분한다. 실패는 던져서 error.tsx가 보여 주고, 404로 굳히지 않는다.
    async getPost(id) {
      try {
        const client = await getClient();
        const [postResult, commentResult] = await Promise.all([
          visiblePosts(client).eq("id", id).maybeSingle(),
          client
            .from("board_comments")
            .select(COMMENT_SELECT)
            .eq("post_id", id)
            .eq("status", "visible")
            .order("created_at", ASC)
            .order("id", ASC),
        ]);
        if (postResult.error) throw postResult.error;
        if (!postResult.data) return undefined;
        let comments: CommentRowWithAuthor[] = [];
        if (commentResult.error) {
          logBoardRepositoryError("getPost.comments", commentResult.error);
        } else {
          comments = asRows<CommentRowWithAuthor>(commentResult.data);
        }
        return mapPostRow(postResult.data as unknown as PostRowWithAuthor, comments);
      } catch (error) {
        logBoardRepositoryError("getPost", error);
        throw new Error(POST_ERROR_MESSAGE);
      }
    },

    getAdjacentPosts: (id) =>
      degrade<{ prev?: BoardPost; next?: BoardPost }>("getAdjacentPosts", {}, async () => {
        const client = await getClient();
        const { data, error } = await client
          .from("board_posts")
          .select("created_at")
          .eq("id", id)
          .eq("status", "visible")
          .neq("category", "notice")
          .maybeSingle();
        if (error) throw error;
        const createdAt = (data as { created_at?: string } | null)?.created_at;
        if (!createdAt) return {};
        const [prev, next] = await Promise.all([
          fetchNeighbor(client, createdAt, id, "newer"),
          fetchNeighbor(client, createdAt, id, "older"),
        ]);
        return { ...(prev ? { prev } : {}), ...(next ? { next } : {}) };
      }),

    getPopularThisWeek: (limit = 5) =>
      degrade<BoardPost[]>("getPopularThisWeek", [], async () => {
        const client = await getClient();
        const since = new Date(now() - POPULAR_WINDOW_DAYS * DAY_MS).toISOString();
        const { data, error } = await visiblePosts(client)
          .neq("category", "notice")
          .gte("created_at", since)
          .order("views", DESC)
          .order("created_at", DESC)
          .order("id", DESC)
          .limit(Math.max(0, limit));
        if (error) throw error;
        return mapPostRows(asRows<PostRowWithAuthor>(data));
      }),

    getUnansweredQuestions: (limit = 3) =>
      degrade<BoardPost[]>("getUnansweredQuestions", [], async () => {
        const client = await getClient();
        const { data, error } = await visiblePosts(client)
          .eq("category", "question")
          .lte("comment_count", UNANSWERED_MAX_COMMENTS)
          .order("created_at", DESC)
          .order("id", DESC)
          .limit(Math.max(0, limit));
        if (error) throw error;
        return mapPostRows(asRows<PostRowWithAuthor>(data));
      }),

    getViewerState: (postId) =>
      degrade<ViewerState>("getViewerState", ANONYMOUS_VIEWER, async () => {
        const client = await getClient();
        const { data, error } = await client.auth.getUser();
        const userId = data.user?.id;
        if (error || !userId) return ANONYMOUS_VIEWER;
        try {
          return await fetchViewerState(client, userId, postId);
        } catch (failure) {
          logBoardRepositoryError("getViewerState", failure);
          return { ...ANONYMOUS_VIEWER, loggedIn: true, userId };
        }
      }),
  };
}

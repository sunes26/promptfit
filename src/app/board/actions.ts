"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { reportError } from "@/lib/monitoring";
import { resolveActionContext, resolveAnonymousClient } from "@/lib/board/action-context";
import { failure, isExpectedDeleteRejection, mapDbError, mapDeleteError } from "@/lib/board/action-errors";
import { createCommentSchema, parseInput, reportSchema, targetIdSchema } from "@/lib/board/action-schemas";
import { COMMENT_LIKE, POST_LIKE, POST_SCRAP, toggleMembership } from "@/lib/board/action-toggle";
import type {
  ActionFailure,
  ActionResult,
  ToggleLikeResult,
  ToggleScrapResult,
} from "@/lib/board/action-types";
import { BOARD_BASE_PATH, boardPostPath } from "@/lib/board/constants";
import { validateEdit, validateWrite, type WriteFormValues } from "@/lib/board/write-schema";

const VIEW_COOKIE_PREFIX = "bv_";
const VIEW_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24;

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function toWriteValues(input: unknown): WriteFormValues {
  const record = typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
  return { category: asText(record.category), title: asText(record.title), body: asText(record.body) };
}

/** 글 등록. 성공하면 새 글로 redirect 하므로 실패했을 때만 값이 돌아온다. */
export async function createPostAction(input: unknown): Promise<ActionFailure> {
  const validated = validateWrite(toWriteValues(input));
  if (!validated.ok) {
    return failure("invalid", "입력을 확인해 주세요.", validated.errors);
  }
  const session = await resolveActionContext();
  if (!session.ok) return session;

  const { supabase, userId } = session.ctx;
  const { category, title, body } = validated.data;
  let postId: number;
  try {
    const { data, error } = await supabase
      .from("board_posts")
      .insert({ author_id: userId, category, title, body })
      .select("id")
      .single();
    if (error) {
      reportError(error, { where: "board/createPost" });
      return mapDbError(error, "post");
    }
    postId = Number(data?.id);
    // 금칙어 '자동 숨김'에 걸리면 방금 쓴 글이 보이지 않는다. 404로 보내지 말고 알려 준다.
    const { data: shown } = await supabase.from("board_posts").select("id").eq("id", postId).maybeSingle();
    if (shown === null) return failure("failed", "글을 등록했지만 운영자가 확인하기 전까지는 보이지 않아요.");
  } catch (error) {
    reportError(error, { where: "board/createPost" });
    return failure("failed");
  }
  if (!Number.isSafeInteger(postId) || postId <= 0) return failure("failed");

  revalidatePath(BOARD_BASE_PATH);
  // redirect()는 예외를 던져 이동하므로 try 밖에서 부른다.
  redirect(boardPostPath(postId));
}

/**
 * 내 글 수정(제목·내용만. 분류는 바꿀 수 없다). 작성자 확인은 RLS(본인·visible)와 author_id 조건이 맞물려 하고,
 * '수정됨' 시각(edited_at)은 DB 트리거가 넣는다. 성공하면 글 상세로 redirect 하므로 실패했을 때만 값이 돌아온다.
 */
export async function updatePostAction(input: unknown): Promise<ActionFailure> {
  const record = typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
  const parsedId = parseInput(targetIdSchema, record.postId);
  if (!parsedId.ok) return parsedId;
  const validated = validateEdit({ title: asText(record.title), body: asText(record.body) });
  if (!validated.ok) return failure("invalid", "입력을 확인해 주세요.", validated.errors);
  const session = await resolveActionContext();
  if (!session.ok) return session;

  const postId = parsedId.data;
  try {
    const { data, error } = await session.ctx.supabase
      .from("board_posts")
      .update({ title: validated.data.title, body: validated.data.body })
      .eq("id", postId)
      .eq("author_id", session.ctx.userId)
      .select("id");
    if (error) {
      reportError(error, { where: "board/updatePost" });
      return mapDbError(error, "post");
    }
    if (!Array.isArray(data) || data.length === 0) {
      return failure("failed", "수정할 수 있는 글이 아니에요. 삭제됐거나 내 글이 아닐 수 있어요.");
    }
    // 금칙어 '자동 숨김'에 걸리면 수정한 글이 보이지 않는다(트리거가 RETURNING 뒤에 바꾼다). 404로 보내지 말고 알려 준다.
    const { data: shown } = await session.ctx.supabase.from("board_posts").select("id").eq("id", postId).maybeSingle();
    if (shown === null) return failure("failed", "수정은 저장했지만 운영자가 확인하기 전까지는 보이지 않아요.");
  } catch (error) {
    reportError(error, { where: "board/updatePost" });
    return failure("failed");
  }
  revalidatePath(BOARD_BASE_PATH);
  revalidatePath(boardPostPath(postId));
  // redirect()는 예외를 던져 이동하므로 try 밖에서 부른다.
  redirect(boardPostPath(postId));
}

export async function createCommentAction(input: unknown): Promise<ActionResult> {
  const parsed = parseInput(createCommentSchema, input);
  if (!parsed.ok) return parsed;
  const session = await resolveActionContext();
  if (!session.ok) return session;

  const { postId, parentId, body } = parsed.data;
  try {
    const { error } = await session.ctx.supabase
      .from("board_comments")
      .insert({ post_id: postId, author_id: session.ctx.userId, parent_id: parentId ?? null, body });
    if (error) {
      reportError(error, { where: "board/createComment" });
      return mapDbError(error, "comment");
    }
  } catch (error) {
    reportError(error, { where: "board/createComment" });
    return failure("failed");
  }
  revalidatePath(boardPostPath(postId));
  return { ok: true };
}

/** 내 글 삭제(소프트 삭제 RPC). 소유자·로그인·이메일 확인은 DB가 판정한다. 성공하면 목록으로 redirect. */
export async function deletePostAction(postId: unknown): Promise<ActionFailure> {
  const parsed = parseInput(targetIdSchema, postId);
  if (!parsed.ok) return parsed;
  const session = await resolveActionContext();
  if (!session.ok) return session;

  try {
    const { error } = await session.ctx.supabase.rpc("delete_own_post", { p_post_id: parsed.data });
    if (error) {
      if (!isExpectedDeleteRejection(error)) reportError(error, { where: "board/deletePost" });
      return mapDeleteError(error, "post");
    }
  } catch (error) {
    reportError(error, { where: "board/deletePost" });
    return failure("failed");
  }
  revalidatePath(BOARD_BASE_PATH);
  // redirect()는 예외를 던져 이동하므로 try 밖에서 부른다.
  redirect(BOARD_BASE_PATH);
}

/** 내 댓글 삭제(소프트 삭제 RPC). 어느 글의 댓글인지 입력으로 받지 않으므로 글 상세 페이지 전체를 갱신한다. */
export async function deleteCommentAction(commentId: unknown): Promise<ActionResult> {
  const parsed = parseInput(targetIdSchema, commentId);
  if (!parsed.ok) return parsed;
  const session = await resolveActionContext();
  if (!session.ok) return session;

  try {
    const { error } = await session.ctx.supabase.rpc("delete_own_comment", { p_comment_id: parsed.data });
    if (error) {
      if (!isExpectedDeleteRejection(error)) reportError(error, { where: "board/deleteComment" });
      return mapDeleteError(error, "comment");
    }
  } catch (error) {
    reportError(error, { where: "board/deleteComment" });
    return failure("failed");
  }
  revalidatePath(`${BOARD_BASE_PATH}/[id]`, "page");
  return { ok: true };
}

export async function togglePostLikeAction(postId: unknown): Promise<ToggleLikeResult> {
  const parsed = parseInput(targetIdSchema, postId);
  if (!parsed.ok) return parsed;
  const session = await resolveActionContext();
  if (!session.ok) return session;
  try {
    const result = await toggleMembership(session.ctx.supabase, POST_LIKE, parsed.data, session.ctx.userId);
    return result.ok ? { ok: true, liked: result.active } : result;
  } catch (error) {
    reportError(error, { where: "board/togglePostLike" });
    return failure("failed");
  }
}

export async function togglePostScrapAction(postId: unknown): Promise<ToggleScrapResult> {
  const parsed = parseInput(targetIdSchema, postId);
  if (!parsed.ok) return parsed;
  const session = await resolveActionContext();
  if (!session.ok) return session;
  try {
    const result = await toggleMembership(session.ctx.supabase, POST_SCRAP, parsed.data, session.ctx.userId);
    return result.ok ? { ok: true, scrapped: result.active } : result;
  } catch (error) {
    reportError(error, { where: "board/togglePostScrap" });
    return failure("failed");
  }
}

export async function toggleCommentLikeAction(commentId: unknown): Promise<ToggleLikeResult> {
  const parsed = parseInput(targetIdSchema, commentId);
  if (!parsed.ok) return parsed;
  const session = await resolveActionContext();
  if (!session.ok) return session;
  try {
    const result = await toggleMembership(session.ctx.supabase, COMMENT_LIKE, parsed.data, session.ctx.userId);
    return result.ok ? { ok: true, liked: result.active } : result;
  } catch (error) {
    reportError(error, { where: "board/toggleCommentLike" });
    return failure("failed");
  }
}

export async function reportAction(input: unknown): Promise<ActionResult> {
  const parsed = parseInput(reportSchema, input);
  if (!parsed.ok) return parsed;
  const session = await resolveActionContext();
  if (!session.ok) return session;

  const { targetType, targetId, reason, detail } = parsed.data;
  try {
    const { error } = await session.ctx.supabase.from("board_reports").insert({
      reporter_id: session.ctx.userId,
      target_type: targetType,
      target_id: targetId,
      reason,
      detail: detail ? detail : null,
    });
    if (error) {
      // 중복 신고 같은 정상적인 거절은 오류로 기록하지 않는다.
      if (error.code !== "23505") reportError(error, { where: "board/report" });
      return mapDbError(error, "report", targetType);
    }
  } catch (error) {
    reportError(error, { where: "board/report" });
    return failure("failed");
  }
  return { ok: true };
}

/** 조회수 +1. 같은 사람은 글마다 24시간에 한 번만 센다. 실패는 조용히 넘긴다(대략치). */
export async function recordViewAction(postId: unknown): Promise<void> {
  const parsed = parseInput(targetIdSchema, postId);
  if (!parsed.ok) return;
  try {
    const cookieStore = await cookies();
    const cookieName = `${VIEW_COOKIE_PREFIX}${parsed.data}`;
    if (cookieStore.has(cookieName)) return;
    const supabase = await resolveAnonymousClient();
    if (!supabase) return;
    const { error } = await supabase.rpc("increment_post_views", { p_post_id: parsed.data });
    if (error) return;
    cookieStore.set(cookieName, "1", {
      httpOnly: true,
      sameSite: "lax",
      maxAge: VIEW_COOKIE_MAX_AGE_SECONDS,
      path: BOARD_BASE_PATH,
      secure: process.env.NODE_ENV === "production",
    });
  } catch {
    // 조회수는 대략치라 실패해도 화면에는 영향이 없다.
  }
}

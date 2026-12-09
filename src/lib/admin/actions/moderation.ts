"use server";

import { revalidatePath } from "next/cache";
import { ADMIN_MESSAGES, fail, mapRpcError } from "@/lib/admin/errors";
import { resolveStaff } from "@/lib/admin/guard";
import {
  resolveReportSchema,
  setContentStatusSchema,
  setPinnedSchema,
} from "@/lib/admin/schemas";
import type { AdminActionResult } from "@/lib/admin/types";
import { reportError } from "@/lib/monitoring";

function invalid(message?: string): AdminActionResult {
  return fail(message ?? ADMIN_MESSAGES.invalid);
}

/** 글·댓글 숨김/복구/삭제. 사유 필수, 감사 로그는 DB가 같은 트랜잭션으로 남긴다. */
export async function setContentStatusAction(input: unknown): Promise<AdminActionResult> {
  const parsed = setContentStatusSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message);
  const ctx = await resolveStaff();
  if (!ctx) return fail(ADMIN_MESSAGES.forbidden);

  const { targetType, id, status, reason } = parsed.data;
  const { error } =
    targetType === "post"
      ? await ctx.supabase.rpc("admin_set_post_status", { p_post_id: id, p_status: status, p_reason: reason })
      : await ctx.supabase.rpc("admin_set_comment_status", { p_comment_id: id, p_status: status, p_reason: reason });
  if (error) {
    reportError(error, { where: "admin/setContentStatus" });
    return mapRpcError(error);
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/board");
  return { ok: true };
}

export async function setPostPinnedAction(input: unknown): Promise<AdminActionResult> {
  const parsed = setPinnedSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message);
  const ctx = await resolveStaff();
  if (!ctx) return fail(ADMIN_MESSAGES.forbidden);

  const { id, pinned, reason } = parsed.data;
  const { error } = await ctx.supabase.rpc("admin_set_post_pinned", {
    p_post_id: id,
    p_pinned: pinned,
    p_reason: reason,
  });
  if (error) {
    reportError(error, { where: "admin/setPostPinned" });
    return mapRpcError(error);
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/board");
  return { ok: true };
}

/** 같은 대상의 열린 신고를 한꺼번에 닫는다(조치함/기각). */
export async function resolveReportAction(input: unknown): Promise<AdminActionResult> {
  const parsed = resolveReportSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message);
  const ctx = await resolveStaff();
  if (!ctx) return fail(ADMIN_MESSAGES.forbidden);

  const { targetType, id, resolution, note } = parsed.data;
  const { error } = await ctx.supabase.rpc("admin_resolve_report", {
    p_target_type: targetType,
    p_target_id: id,
    p_resolution: resolution,
    p_note: note,
  });
  if (error) {
    reportError(error, { where: "admin/resolveReport" });
    return mapRpcError(error);
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

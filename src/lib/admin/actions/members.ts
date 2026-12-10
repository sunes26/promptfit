"use server";

import { revalidatePath } from "next/cache";
import { ADMIN_MESSAGES, fail, mapRpcError } from "@/lib/admin/errors";
import { resolveAdmin, resolveStaff } from "@/lib/admin/guard";
import { applySanctionSchema, liftBanSchema, setRoleSchema } from "@/lib/admin/schemas";
import type { AdminActionResult } from "@/lib/admin/types";
import { reportError } from "@/lib/monitoring";

/** 경고·글쓰기 정지. 사유 필수. 본인·관리자(·운영진은 관리자만)는 DB가 막는다. */
export async function applySanctionAction(input: unknown): Promise<AdminActionResult> {
  const parsed = applySanctionSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? ADMIN_MESSAGES.invalid);
  const ctx = await resolveStaff();
  if (!ctx) return fail(ADMIN_MESSAGES.forbidden);

  const { userId, kind, days, reason } = parsed.data;
  const { error } = await ctx.supabase.rpc("admin_apply_sanction", {
    p_user_id: userId,
    p_kind: kind,
    p_days: kind === "write_ban" ? days : null,
    p_reason: reason,
  });
  if (error) {
    reportError(error, { where: "admin/applySanction" });
    return mapRpcError(error);
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function liftBanAction(input: unknown): Promise<AdminActionResult> {
  const parsed = liftBanSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? ADMIN_MESSAGES.invalid);
  const ctx = await resolveStaff();
  if (!ctx) return fail(ADMIN_MESSAGES.forbidden);

  const { error } = await ctx.supabase.rpc("admin_lift_ban", { p_user_id: parsed.data.userId, p_reason: parsed.data.reason });
  if (error) {
    reportError(error, { where: "admin/liftBan" });
    return mapRpcError(error);
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** 권한 변경. 관리자만(DB가 한 번 더 확인한다). */
export async function setRoleAction(input: unknown): Promise<AdminActionResult> {
  const parsed = setRoleSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? ADMIN_MESSAGES.invalid);
  const ctx = await resolveAdmin();
  if (!ctx) return fail(ADMIN_MESSAGES.forbidden);

  const { userId, role, reason } = parsed.data;
  const { error } = await ctx.supabase.rpc("admin_set_role", { p_user_id: userId, p_role: role, p_reason: reason });
  if (error) {
    reportError(error, { where: "admin/setRole" });
    return mapRpcError(error);
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

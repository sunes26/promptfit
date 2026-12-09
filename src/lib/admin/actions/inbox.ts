"use server";

import { revalidatePath } from "next/cache";
import { ADMIN_MESSAGES, fail, mapRpcError } from "@/lib/admin/errors";
import { resolveStaff } from "@/lib/admin/guard";
import { setInboxStatusSchema } from "@/lib/admin/schemas";
import type { AdminActionResult } from "@/lib/admin/types";
import { reportError } from "@/lib/monitoring";

/** 오류 제보·강의 요청·문의의 상태와 메모를 바꾼다. */
export async function setInboxStatusAction(input: unknown): Promise<AdminActionResult> {
  const parsed = setInboxStatusSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? ADMIN_MESSAGES.invalid);
  const ctx = await resolveStaff();
  if (!ctx) return fail(ADMIN_MESSAGES.forbidden);

  const { kind, id, status, note } = parsed.data;
  const { error } = await ctx.supabase.rpc("admin_set_inbox_status", {
    p_kind: kind,
    p_id: id,
    p_status: status,
    p_note: note ?? null,
  });
  if (error) {
    reportError(error, { where: "admin/setInboxStatus" });
    return mapRpcError(error);
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

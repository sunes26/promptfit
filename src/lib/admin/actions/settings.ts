"use server";

import { revalidatePath, updateTag } from "next/cache";
import { ADMIN_MESSAGES, fail, mapRpcError } from "@/lib/admin/errors";
import { resolveAdmin } from "@/lib/admin/guard";
import { addBannedWordSchema, removeBannedWordSchema, saveSettingsSchema } from "@/lib/admin/schemas";
import type { AdminActionResult } from "@/lib/admin/types";
import { reportError } from "@/lib/monitoring";
import { SITE_SETTINGS_TAG } from "@/lib/site-settings-server";

/** 공지 배너·기능 스위치 저장(관리자만, DB가 한 번 더 확인하고 감사 로그를 남긴다). */
export async function saveSettingsAction(input: unknown): Promise<AdminActionResult> {
  const parsed = saveSettingsSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? ADMIN_MESSAGES.invalid);
  const ctx = await resolveAdmin();
  if (!ctx) return fail(ADMIN_MESSAGES.forbidden);

  const entries = [
    ["notice_banner", parsed.data.banner],
    ["features", parsed.data.features],
  ] as const;
  for (const [key, value] of entries) {
    const { error } = await ctx.supabase.rpc("admin_set_setting", { p_key: key, p_value: value });
    if (error) {
      reportError(error, { where: "admin/saveSettings" });
      return mapRpcError(error);
    }
  }
  updateTag(SITE_SETTINGS_TAG);
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function addBannedWordAction(input: unknown): Promise<AdminActionResult> {
  const parsed = addBannedWordSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? ADMIN_MESSAGES.invalid);
  const ctx = await resolveAdmin();
  if (!ctx) return fail(ADMIN_MESSAGES.forbidden);

  const { error } = await ctx.supabase.rpc("admin_add_banned_word", { p_pattern: parsed.data.pattern, p_mode: parsed.data.mode });
  if (error) {
    reportError(error, { where: "admin/addBannedWord" });
    return mapRpcError(error);
  }
  revalidatePath("/admin/banned-words");
  return { ok: true };
}

export async function removeBannedWordAction(input: unknown): Promise<AdminActionResult> {
  const parsed = removeBannedWordSchema.safeParse(input);
  if (!parsed.success) return fail(ADMIN_MESSAGES.invalid);
  const ctx = await resolveAdmin();
  if (!ctx) return fail(ADMIN_MESSAGES.forbidden);

  const { error } = await ctx.supabase.rpc("admin_remove_banned_word", { p_id: parsed.data.id });
  if (error) {
    reportError(error, { where: "admin/removeBannedWord" });
    return mapRpcError(error);
  }
  revalidatePath("/admin/banned-words");
  return { ok: true };
}

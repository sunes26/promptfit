import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { parseSiteSettings, type SiteSettings } from "@/lib/site-settings";

export interface BannedWord {
  readonly id: number;
  readonly pattern: string;
  readonly mode: "block" | "flag";
}

/** 관리 화면은 캐시 없이 지금 값을 읽는다. 금칙어는 RLS로 관리자만 읽힌다. */
export async function getAdminSettings(supabase: SupabaseClient): Promise<{ settings: SiteSettings; words: readonly BannedWord[] }> {
  const [settings, words] = await Promise.all([
    supabase.from("site_settings").select("key, value"),
    supabase.from("banned_words").select("id, pattern, mode").order("created_at", { ascending: false }),
  ]);
  if (settings.error) throw settings.error;
  if (words.error) throw words.error;
  return {
    settings: parseSiteSettings(settings.data ?? []),
    words: (words.data ?? []).map((w) => ({ id: Number(w.id), pattern: String(w.pattern), mode: w.mode === "flag" ? "flag" : "block" })),
  };
}

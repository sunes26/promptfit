import "server-only";

import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { reportError } from "@/lib/monitoring";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { DEFAULT_SETTINGS, activeBanner, kstDate, parseSiteSettings, type NoticeBanner, type SiteSettings } from "./site-settings";

export const SITE_SETTINGS_TAG = "site-settings";

/**
 * 공개 설정 읽기(anon, 쿠키 없음). 한 시간 단위로 캐시하고 관리 화면에서 저장하면 태그를 비운다.
 * 읽지 못하면 기본값(모두 켜짐·배너 없음)으로 둔다. 실제 차단은 DB 트리거가 한다.
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(SITE_SETTINGS_TAG);
  cacheLife("hours");
  const env = readSupabaseEnv();
  if (!env) return DEFAULT_SETTINGS;
  try {
    const client = createClient(env.url, env.publishableKey, { auth: { persistSession: false } });
    const { data, error } = await client.from("site_settings").select("key, value");
    if (error) throw error;
    return parseSiteSettings(data ?? []);
  } catch (error: unknown) {
    reportError(error, { where: "site-settings" });
    return DEFAULT_SETTINGS;
  }
}

/** 오늘(한국 날짜) 기준으로 보여 줄 배너. 날짜 계산도 캐시 안에서 한다. */
export async function getActiveBanner(): Promise<NoticeBanner | null> {
  "use cache";
  cacheTag(SITE_SETTINGS_TAG);
  cacheLife("hours");
  const { banner } = await getSiteSettings();
  return activeBanner(banner, kstDate(Date.now()));
}

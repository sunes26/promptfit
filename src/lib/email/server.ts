import "server-only";

import { timingSafeEqual } from "node:crypto";
import { LEGAL_CONTACT_EMAIL } from "@/content-legal/types";
import { SITE } from "@/lib/site";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { currentEmailConfig } from "./config";
import type { EmailContext } from "./dispatch";

/** 서버에서 쓰는 발송 문맥. service_role 키가 없으면 null(아무것도 하지 않는다). */
export function createEmailContext(): EmailContext | null {
  const db = createSupabaseAdminClient();
  if (!db) return null;
  return {
    db,
    config: currentEmailConfig(),
    siteUrl: SITE.url,
    contactEmail: SITE.contactEmail || LEGAL_CONTACT_EMAIL,
  };
}

/** Vercel Cron이 보내는 `Authorization: Bearer ${CRON_SECRET}` 확인. 비밀값이 없으면 항상 거절. */
export function isAuthorizedCron(request: Request, secret: string | undefined = process.env.CRON_SECRET): boolean {
  if (!secret || secret.length < 16) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

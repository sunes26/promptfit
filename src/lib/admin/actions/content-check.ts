"use server";

import { ADMIN_MESSAGES } from "@/lib/admin/errors";
import { collectContentPages } from "@/lib/admin/content-check";
import { resolveStaff } from "@/lib/admin/guard";
import { checkLinks, type LinkReport } from "@/lib/admin/link-check";
import { reportError } from "@/lib/monitoring";

export type LinkCheckResult = { readonly ok: true; readonly report: LinkReport } | { readonly ok: false; readonly message: string };

/** 바깥 링크 다시 검사. 결과는 저장하지 않고 화면에만 보여 준다. */
export async function checkContentLinksAction(): Promise<LinkCheckResult> {
  const ctx = await resolveStaff();
  if (!ctx) return { ok: false, message: ADMIN_MESSAGES.forbidden };
  try {
    return { ok: true, report: await checkLinks(collectContentPages().flatMap((p) => p.links)) };
  } catch (error: unknown) {
    reportError(error, { where: "admin/checkContentLinks" });
    return { ok: false, message: ADMIN_MESSAGES.failed };
  }
}

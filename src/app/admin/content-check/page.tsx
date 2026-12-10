import type { Metadata } from "next";
import { io } from "next/cache";
import { ContentCheck } from "@/components/admin/content/ContentCheck";
import { currentTimeMs } from "@/components/admin/primitives";
import { collectContentPages, getOpenReportCounts } from "@/lib/admin/content-check";
import { requireStaff } from "@/lib/admin/guard";
import { reportError } from "@/lib/monitoring";

export const metadata: Metadata = { title: "콘텐츠 점검" };

export const instant = false;

/** '다시 검사'(서버 액션)가 바깥 링크 수백 개를 확인한다. */
export const maxDuration = 180;

export default async function AdminContentPage() {
  const ctx = await requireStaff();
  await io();

  let reports: Readonly<Record<string, number>> | null = null;
  try {
    reports = await getOpenReportCounts(ctx.supabase);
  } catch (error: unknown) {
    reportError(error, { where: "admin/content" });
  }

  return <ContentCheck pages={collectContentPages()} reports={reports} nowMs={currentTimeMs()} />;
}

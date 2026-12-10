import type { Metadata } from "next";
import { io } from "next/cache";
import { PageHeader } from "@/components/admin/primitives";
import { BannedWords } from "@/components/admin/settings/BannedWords";
import { requireAdmin } from "@/lib/admin/guard";
import { getAdminSettings } from "@/lib/admin/settings";
import { reportError } from "@/lib/monitoring";

export const metadata: Metadata = { title: "금칙어" };

export const instant = false;

export default async function AdminBannedWordsPage() {
  const ctx = await requireAdmin();
  await io();

  let data = null;
  try {
    data = await getAdminSettings(ctx.supabase);
  } catch (error: unknown) {
    reportError(error, { where: "admin/banned-words" });
  }

  return (
    <>
      <PageHeader title="금칙어" description="게시판 글·댓글에서 막거나 자동으로 숨길 표현을 관리해요. 서식 기호를 빼고도 비교해요." />
      {data === null ? (
        <p role="alert" className="rounded-card border border-border-default bg-bg-card p-6 text-body text-text-secondary">
          금칙어를 불러오지 못했어요. 잠시 뒤에 다시 시도해 주세요.
        </p>
      ) : (
        <div className="max-w-xl">
          <BannedWords words={data.words} />
        </div>
      )}
    </>
  );
}

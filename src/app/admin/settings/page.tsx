import type { Metadata } from "next";
import { io } from "next/cache";
import { PageHeader } from "@/components/admin/primitives";
import { BannedWords } from "@/components/admin/settings/BannedWords";
import { SettingsForm } from "@/components/admin/settings/SettingsForm";
import { requireAdmin } from "@/lib/admin/guard";
import { getAdminSettings } from "@/lib/admin/settings";
import { reportError } from "@/lib/monitoring";

export const metadata: Metadata = { title: "사이트 설정" };

export const instant = false;

export default async function AdminSettingsPage() {
  const ctx = await requireAdmin();
  await io();

  let data = null;
  try {
    data = await getAdminSettings(ctx.supabase);
  } catch (error: unknown) {
    reportError(error, { where: "admin/settings" });
  }

  return (
    <>
      <PageHeader title="사이트 설정" description="공지 배너와 기능 스위치, 금칙어를 한곳에서 관리해요." />
      {data === null ? (
        <p role="alert" className="rounded-card border border-border-default bg-bg-card p-6 text-body text-text-secondary">
          설정을 불러오지 못했어요. 잠시 뒤에 다시 시도해 주세요.
        </p>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <SettingsForm initial={data.settings} />
          <BannedWords words={data.words} />
        </div>
      )}
    </>
  );
}

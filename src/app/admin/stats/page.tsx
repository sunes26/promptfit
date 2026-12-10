import type { Metadata } from "next";
import { io } from "next/cache";
import { PageHeader } from "@/components/admin/primitives";
import { requireStaff } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "학습 통계" };

export const instant = false;

/**
 * 시안 A09의 '연결 전' 상태. 지금은 GA4로 보내기만 하고 읽어 오는 연동(Data API)이 없어
 * 숫자를 지어내지 않고 안내만 보여 준다.
 */
export default async function AdminStatsPage() {
  await requireStaff();
  await io();

  return (
    <>
      <PageHeader title="학습 통계" description="GA4에서 가져온 방문·학습 지표예요. 개인 단위 정보는 보이지 않아요." />
      <section aria-labelledby="stats-connect" className="flex flex-col gap-2 rounded-card border border-border-default bg-bg-card p-8">
        <h2 id="stats-connect" className="text-body font-bold text-text-primary">
          GA4 연결이 필요해요
        </h2>
        <p className="text-body-sm text-text-secondary">
          통계를 읽어 오는 연동이 아직 없어서 이 화면은 비어 있어요. 연결하면 방문자, 강의 시작·완주율, 가입 전환율, 유입 경로, 많이 본 페이지를 여기서 봐요.
        </p>
        <p className="text-body-sm text-text-secondary">연결 전에도 방문 기록은 GA4(Google 애널리틱스) 화면에서 직접 볼 수 있어요.</p>
      </section>
      <p className="rounded-card bg-warning-weak px-5 py-3 text-body-sm text-warning-strong">
        <strong className="mr-3">안내</strong>연결에는 GA4 속성 ID와 읽기 권한이 있는 서비스 계정이 필요해요.
      </p>
    </>
  );
}

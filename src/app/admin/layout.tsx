import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { requireStaff } from "@/lib/admin/guard";
import { getSidebarCounts } from "@/lib/admin/queries";

/**
 * 관리자 영역은 매 요청 세션을 읽으므로 막혀도 되는 경로로 둔다(board와 같은 설정).
 * 검색 결과에 올라오면 안 되므로 색인·링크 따라가기를 끈다(+ robots.txt, X-Robots-Tag).
 */
export const instant = false;

export const metadata: Metadata = {
  title: { default: "관리자", template: "%s · 관리자" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // 레이아웃에서도 확인하지만, 판단 지점은 각 page/액션의 가드다(클라이언트 이동 때 레이아웃은 다시 안 돌 수 있다).
  const ctx = await requireStaff();
  const counts = await getSidebarCounts(ctx.supabase);
  return (
    <AdminShell ctx={ctx} counts={counts}>
      {children}
    </AdminShell>
  );
}

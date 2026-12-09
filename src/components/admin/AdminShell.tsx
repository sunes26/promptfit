import Link from "next/link";
import type { ReactNode } from "react";
import type { AdminContext } from "@/lib/admin/guard";
import type { SidebarCounts } from "@/lib/admin/queries";
import { AdminNav, type AdminNavGroup } from "./AdminNav";

/** 사이드바 메뉴. 이번 단계(A~D)에서 만든 화면만 연다. */
export function buildNavGroups(counts: SidebarCounts): readonly AdminNavGroup[] {
  return [
    { title: "개요", items: [{ href: "/admin", label: "대시보드" }] },
    {
      title: "처리함",
      items: [
        { href: "/admin/reports", label: "신고 처리함", count: counts.reports },
        { href: "/admin/board", label: "게시판 관리" },
        { href: "/admin/inbox/error-reports", label: "오류 제보", count: counts.errorReports },
        { href: "/admin/inbox/course-requests", label: "강의 요청", count: counts.courseRequests },
        { href: "/admin/inbox/contact", label: "문의", count: counts.contact },
      ],
    },
  ];
}

const ROLE_LABEL = { admin: "관리자", moderator: "운영진" } as const;

interface AdminShellProps {
  ctx: Pick<AdminContext, "nickname" | "role">;
  counts: SidebarCounts;
  children: ReactNode;
}

/** 관리자 공통 틀: 왼쪽 어두운 사이드바 + 상단 바 + 본문. 데스크톱 우선(1024px 이상에서 사이드바 고정). */
export function AdminShell({ ctx, counts, children }: AdminShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg-surface lg:flex-row">
      <aside className="flex shrink-0 flex-col gap-6 bg-bg-inverse p-4 lg:sticky lg:top-0 lg:h-dvh lg:w-[248px] lg:overflow-y-auto">
        <Link href="/admin" className="flex items-center gap-2 px-2 pt-1 text-text-inverse">
          <span className="grid size-7 place-items-center rounded-control bg-accent text-body-sm font-black">P</span>
          <span className="text-body font-bold">프롬핏</span>
          <span className="rounded-full bg-accent px-2 py-0.5 text-label font-bold">ADMIN</span>
        </Link>
        <AdminNav groups={buildNavGroups(counts)} />
        <div className="mt-auto rounded-control border border-text-inverse/20 px-3 py-2.5 text-text-inverse">
          <p className="text-body-sm font-bold">{ctx.nickname}</p>
          <p className="text-caption text-text-inverse/70">{ROLE_LABEL[ctx.role]}</p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 items-center justify-end gap-4 border-b border-border-default bg-bg-card px-8">
          <Link href="/" className="text-body-sm font-medium text-text-secondary hover:text-text-primary">
            사이트 보기 ↗
          </Link>
        </header>
        <main className="flex flex-col gap-6 p-8">{children}</main>
      </div>
    </div>
  );
}

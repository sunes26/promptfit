import Link from "next/link";
import type { ReactNode } from "react";
import type { AdminContext } from "@/lib/admin/guard";
import type { SidebarCounts } from "@/lib/admin/queries";
import { AdminLogoutButton } from "./AdminLogoutButton";
import { AdminNav, type AdminNavGroup } from "./AdminNav";
import { AdminTopBar } from "./AdminTopBar";

/** 사이드바 메뉴. 이번 단계(A~D)에서 만든 화면만 연다. */
export function buildNavGroups(counts: SidebarCounts, role: AdminContext["role"] = "moderator"): readonly AdminNavGroup[] {
  const groups: AdminNavGroup[] = [
    { title: "개요", items: [{ href: "/admin", label: "대시보드", icon: "dashboard" }] },
    {
      title: "처리함",
      items: [
        { href: "/admin/reports", label: "신고 처리함", icon: "reports", count: counts.reports },
        { href: "/admin/board", label: "게시판 관리", icon: "board" },
        { href: "/admin/inbox/error-reports", label: "오류 제보", icon: "errors", count: counts.errorReports },
        { href: "/admin/inbox/course-requests", label: "강의 요청", icon: "courses", count: counts.courseRequests },
        { href: "/admin/inbox/contact", label: "문의", icon: "contact", count: counts.contact },
      ],
    },
    { title: "회원", items: [{ href: "/admin/members", label: "회원 관리", icon: "members" }] },
    {
      title: "운영",
      items: [
        { href: "/admin/stats", label: "학습 통계", icon: "stats" },
        { href: "/admin/content-check", label: "콘텐츠 점검", icon: "content" },
      ],
    },
  ];
  // 설정·감사 로그는 관리자만 쓸 수 있다(DB 규칙과 같다).
  if (role === "admin") groups.push({ title: "설정", items: [
    { href: "/admin/settings", label: "사이트 설정", icon: "settings" },
    { href: "/admin/banned-words", label: "금칙어", icon: "banned" },
    { href: "/admin/audit-log", label: "감사 로그", icon: "audit" },
  ] });
  return groups;
}

interface AdminShellProps {
  ctx: Pick<AdminContext, "nickname" | "role">;
  counts: SidebarCounts;
  children: ReactNode;
}

/** 관리자 공통 틀: 왼쪽 어두운 사이드바 + 상단 바 + 본문. 사이트 헤더·푸터는 data-admin-shell을 보고 globals.css가 가린다(SiteChrome 참고). 1024px 이상에서 사이드바가 화면 높이만큼 따라온다. */
export function AdminShell({ ctx, counts, children }: AdminShellProps) {
  return (
    <div data-admin-shell="" className="flex min-h-dvh flex-col bg-bg-surface lg:flex-row">
      <aside className="shrink-0 bg-bg-inverse lg:w-[248px]">
        <div className="flex flex-col gap-6 p-4 lg:sticky lg:top-0 lg:h-dvh">
          <Link href="/admin" className="flex items-center gap-2 px-2 pt-1 text-text-inverse">
            <span className="grid size-7 place-items-center rounded-control bg-accent text-body-sm font-black">P</span>
            <span className="text-body font-bold">프롬핏</span>
            <span className="rounded-full bg-accent px-2 py-0.5 text-label font-bold">ADMIN</span>
          </Link>
          {/* 메뉴가 길면 메뉴만 스크롤하고 아래 운영자 카드는 항상 보인다. */}
          <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            <AdminNav groups={buildNavGroups(counts, ctx.role)} />
          </div>
          <div className="flex shrink-0 items-center gap-3 rounded-control border border-text-inverse/20 px-3 py-2.5 text-text-inverse">
            <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-bg-card text-caption font-bold text-accent">
              {ctx.nickname.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-body-sm font-bold">{ctx.nickname}</p>
              <p className="flex items-center gap-1.5 text-caption text-text-inverse/70">
                <span>{ctx.role}</span>
                <span aria-hidden="true">·</span>
                <AdminLogoutButton />
              </p>
            </div>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopBar nickname={ctx.nickname} />
        <main className="flex flex-col gap-6 p-8">{children}</main>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LABELS: readonly (readonly [string, string])[] = [
  ["/admin/reports", "신고 처리함"],
  ["/admin/board", "게시판 관리"],
  ["/admin/inbox/error-reports", "오류 제보"],
  ["/admin/inbox/course-requests", "강의 요청"],
  ["/admin/settings", "사이트 설정"],
  ["/admin/banned-words", "금칙어"],
  ["/admin/inbox/contact", "문의"],
  ["/admin/members", "회원 관리"],
  ["/admin/content-check", "콘텐츠 점검"],
  ["/admin/stats", "학습 통계"],
  ["/admin/audit-log", "감사 로그"],
];

/** 현재 경로에 맞는 화면 이름. 모르는 경로는 '관리자'. */
export function breadcrumbLabel(pathname: string): string {
  if (pathname === "/admin") return "대시보드";
  const hit = LABELS.find(([href]) => pathname === href || pathname.startsWith(`${href}/`));
  return hit ? hit[1] : "관리자";
}

/** 본문 위 상단 바: '관리자 / 화면 이름', 사이트 보기, 아바타. */
export function AdminTopBar({ nickname }: { nickname: string }) {
  const pathname = usePathname();
  return (
    <header className="flex min-h-16 items-center justify-between gap-4 border-b border-border-default bg-bg-card px-8">
      <p className="text-body-sm text-text-secondary">관리자 / {breadcrumbLabel(pathname)}</p>
      <div className="flex items-center gap-4">
        <Link href="/" className="text-body-sm font-medium text-text-secondary hover:text-text-primary">
          사이트 보기 ↗
        </Link>
        <span
          aria-hidden="true"
          className="grid size-8 place-items-center rounded-full bg-accent-weak text-caption font-bold text-accent-strong"
        >
          {Array.from(nickname)[0] ?? "?"}
        </span>
      </div>
    </header>
  );
}

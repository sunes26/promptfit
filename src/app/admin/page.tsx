import Link from "next/link";
import { PageHeader } from "@/components/admin/primitives";
import { requireStaff } from "@/lib/admin/guard";
import { getSidebarCounts } from "@/lib/admin/queries";

export const instant = false;

const CARDS = [
  { key: "reports", label: "미처리 신고", href: "/admin/reports" },
  { key: "contact", label: "새 문의", href: "/admin/inbox/contact" },
  { key: "errorReports", label: "새 오류 제보", href: "/admin/inbox/error-reports" },
  { key: "courseRequests", label: "새 강의 요청", href: "/admin/inbox/course-requests" },
] as const;

export default async function AdminHomePage() {
  const ctx = await requireStaff();
  const counts = await getSidebarCounts(ctx.supabase);
  return (
    <>
      <PageHeader title="대시보드" description="처리할 일을 한곳에서 확인해요." />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {CARDS.map((c) => {
          const n = counts[c.key];
          return (
            <li key={c.key}>
              <Link
                href={c.href}
                className={`flex flex-col gap-2 rounded-card border p-5 transition-colors hover:border-text-tertiary ${
                  n > 0 ? "border-warning/40 bg-warning-weak" : "border-border-default bg-bg-card"
                }`}
              >
                <span className="text-caption text-text-secondary">{c.label}</span>
                <span className="text-h2 font-bold text-text-primary">{n}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

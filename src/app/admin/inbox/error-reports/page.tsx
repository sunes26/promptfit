import { InboxScreen, type RawSearchParams } from "@/components/admin/inbox/InboxScreen";
import { requireStaff } from "@/lib/admin/guard";

export const instant = false;

export default async function AdminErrorReportsInboxPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const ctx = await requireStaff();
  return <InboxScreen ctx={ctx} kind="error_report" searchParams={await searchParams} />;
}

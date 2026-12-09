import { InboxScreen, type RawSearchParams } from "@/components/admin/inbox/InboxScreen";
import { requireStaff } from "@/lib/admin/guard";

export const instant = false;

export default async function AdminCourseRequestsInboxPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const ctx = await requireStaff();
  return <InboxScreen ctx={ctx} kind="course_request" searchParams={await searchParams} />;
}

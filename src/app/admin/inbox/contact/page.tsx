import { InboxScreen, type RawSearchParams } from "@/components/admin/inbox/InboxScreen";
import { requireStaff } from "@/lib/admin/guard";

export const instant = false;

export default async function AdminContactInboxPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const ctx = await requireStaff();
  return <InboxScreen ctx={ctx} kind="contact" searchParams={await searchParams} />;
}

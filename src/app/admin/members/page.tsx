import { io } from "next/cache";
import { MemberDetailPanel } from "@/components/admin/members/MemberDetailPanel";
import { MemberSearch } from "@/components/admin/members/MemberSearch";
import { MembersTable } from "@/components/admin/members/MembersTable";
import { MEMBER_FILTERS, MEMBER_FILTER_LABEL, parseMemberQuery, type MemberFilter } from "@/components/admin/members/members-model";
import { AdminPagination, FilterChips, PageHeader, buildHref, currentTimeMs } from "@/components/admin/primitives";
import { requireStaff } from "@/lib/admin/guard";
import { getMemberCounts, getMemberDetail, listMembers, type MemberCounts, type MemberDetail, type MemberRow } from "@/lib/admin/members";
import type { Paged } from "@/lib/admin/queries";
import { parsePage, pickOne } from "@/lib/admin/schemas";
import { reportError } from "@/lib/monitoring";

export const instant = false;

type RawSearchParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminMembersPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const ctx = await requireStaff();
  const sp = await searchParams;
  const filter: MemberFilter = pickOne(first(sp.filter), MEMBER_FILTERS, "all");
  const query = parseMemberQuery(first(sp.q));
  const page = parsePage(first(sp.page));
  const memberParam = first(sp.member);
  const memberId = memberParam && UUID.test(memberParam) ? memberParam : null;
  await io();
  const nowMs = currentTimeMs();

  let list: Paged<MemberRow> | null = null;
  let counts: MemberCounts | null = null;
  let detail: MemberDetail | null = null;
  try {
    [list, counts, detail] = await Promise.all([
      listMembers(ctx.supabase, filter, query, page),
      getMemberCounts(ctx.supabase),
      memberId ? getMemberDetail(ctx.supabase, memberId) : Promise.resolve(null),
    ]);
  } catch (error: unknown) {
    reportError(error, { where: "admin/members/page" });
  }

  const base = (extra: { filter?: string; page?: number; member?: string }) =>
    buildHref("/admin/members", {
      filter: (extra.filter ?? filter) === "all" ? undefined : (extra.filter ?? filter),
      q: query || undefined,
      page: extra.page && extra.page > 1 ? extra.page : undefined,
      member: extra.member,
    });
  const options = MEMBER_FILTERS.map((f) => ({
    value: f,
    label: counts && f !== "all" && f !== "recent" ? `${MEMBER_FILTER_LABEL[f]} ${counts[f]}` : MEMBER_FILTER_LABEL[f],
  }));

  return (
    <>
      <PageHeader title="회원 관리" description="이메일은 관리자에게만 보여요. 제재는 사유가 꼭 필요하고 감사 로그에 남아요." />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChips ariaLabel="회원 분류" options={options} current={filter} hrefFor={(v) => base({ filter: v })} />
        <MemberSearch filter={filter} query={query} />
      </div>
      {list === null ? (
        <p role="alert" className="rounded-card border border-border-default bg-bg-card p-6 text-body text-text-secondary">
          회원을 불러오지 못했어요. 잠시 뒤에 다시 시도해 주세요.
        </p>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex flex-col gap-4">
            <MembersTable
              rows={list.rows}
              selectedId={detail?.id ?? null}
              nowMs={nowMs}
              query={query}
              hrefFor={(id) => base({ page: page, member: id })}
            />
            <AdminPagination page={list.page} pageCount={list.pageCount} hrefFor={(p) => base({ page: p })} />
          </div>
          {detail ? <MemberDetailPanel member={detail} nowMs={nowMs} /> : null}
        </div>
      )}
    </>
  );
}

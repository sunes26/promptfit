import { buildHref, FilterChips, type FilterOption } from "@/components/admin/primitives";
import { BOARD_CATEGORIES } from "@/lib/board/schema";
import { MAX_QUERY_LENGTH, queryParams, withChange, type BoardAdminQuery } from "./params";

export const BOARD_PATH = "/admin/board";

const TAB_OPTIONS: readonly FilterOption[] = [
  { value: "post", label: "글" },
  { value: "comment", label: "댓글" },
];

const STATUS_OPTIONS: readonly FilterOption[] = [
  { value: "all", label: "전체" },
  { value: "visible", label: "공개" },
  { value: "hidden", label: "숨김" },
  { value: "deleted", label: "삭제" },
];

const CATEGORY_OPTIONS: readonly FilterOption[] = [
  { value: "all", label: "모든 분류" },
  ...BOARD_CATEGORIES.map((c) => ({ value: c.id, label: c.label })),
  { value: "notice", label: "공지" },
];

const REPORTED_OPTIONS: readonly FilterOption[] = [{ value: "1", label: "신고 있는 글만" }];

/** 검색 칸에 담아 보낼 나머지 필터(검색해도 유지). */
function hiddenFields(query: BoardAdminQuery): [string, string][] {
  const params = queryParams({ ...query, q: "", page: 1 });
  return Object.entries(params).flatMap(([k, v]) => (v === undefined ? [] : [[k, String(v)] as [string, string]]));
}

export function BoardFilters({ query }: { query: BoardAdminQuery }) {
  const isPost = query.tab === "post";
  const hrefFor = (change: Partial<BoardAdminQuery>) => buildHref(BOARD_PATH, withChange(query, change));
  return (
    <div className="flex flex-col gap-3">
      <FilterChips
        ariaLabel="글·댓글 전환"
        options={TAB_OPTIONS}
        current={query.tab}
        hrefFor={(v) => buildHref(BOARD_PATH, { tab: v === "post" ? undefined : v })}
      />
      <FilterChips
        ariaLabel="상태 필터"
        options={STATUS_OPTIONS}
        current={query.status}
        hrefFor={(v) => hrefFor({ status: v as BoardAdminQuery["status"] })}
      />
      {isPost ? (
        <FilterChips
          ariaLabel="분류 필터"
          options={CATEGORY_OPTIONS}
          current={query.category}
          hrefFor={(v) => hrefFor({ category: v as BoardAdminQuery["category"] })}
        />
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <FilterChips
          ariaLabel="신고 필터"
          options={REPORTED_OPTIONS}
          current={query.reported ? "1" : ""}
          hrefFor={() => hrefFor({ reported: !query.reported })}
        />
        <form method="get" action={BOARD_PATH} role="search" className="flex items-center gap-2">
          {hiddenFields(query).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <input
            type="search"
            name="q"
            defaultValue={query.q}
            maxLength={MAX_QUERY_LENGTH}
            aria-label="제목·본문 검색"
            placeholder="제목·본문 검색"
            className="min-h-9 w-56 rounded-full border border-border-strong bg-bg-card px-4 text-caption text-text-primary placeholder:text-text-tertiary focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            className="min-h-9 rounded-full border border-border-strong bg-bg-card px-4 text-caption font-medium text-text-primary hover:bg-bg-surface"
          >
            검색
          </button>
        </form>
      </div>
    </div>
  );
}

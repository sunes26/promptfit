import { MAX_REPORT_QUERY, type ReportView } from "./report-model";

interface ReportSearchProps {
  readonly view: ReportView;
  readonly query: string;
}

/** 신고된 글·댓글 검색. 보던 탭을 유지한 채 q만 바꾼다. */
export function ReportSearch({ view, query }: ReportSearchProps) {
  return (
    <form method="get" action="/admin/reports" role="search" className="flex items-center gap-2">
      {view !== "open" ? <input type="hidden" name="view" value={view} /> : null}
      <input
        type="search"
        name="q"
        defaultValue={query}
        maxLength={MAX_REPORT_QUERY}
        aria-label="신고 대상 검색"
        placeholder="제목·본문·작성자 검색"
        className="min-h-9 w-64 rounded-full border border-border-strong bg-bg-card px-4 text-caption text-text-primary placeholder:text-text-tertiary focus:border-accent focus:outline-none"
      />
      <button
        type="submit"
        className="min-h-9 rounded-full border border-border-strong bg-bg-card px-4 text-caption font-medium text-text-primary hover:bg-bg-surface"
      >
        검색
      </button>
    </form>
  );
}

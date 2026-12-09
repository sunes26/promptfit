import { MAX_INBOX_QUERY } from "../inbox/inbox-model";
import type { AuditCategory } from "./audit-model";

export function AuditSearch({ category, query }: { category: AuditCategory; query: string }) {
  return (
    <form method="get" action="/admin/audit-log" role="search" className="flex items-center gap-2">
      {category !== "all" ? <input type="hidden" name="category" value={category} /> : null}
      <input
        type="search"
        name="q"
        defaultValue={query}
        maxLength={MAX_INBOX_QUERY}
        aria-label="대상 ID·사유 검색"
        placeholder="대상 ID·사유 검색"
        className="min-h-9 w-60 rounded-full border border-border-strong bg-bg-card px-4 text-caption text-text-primary placeholder:text-text-tertiary focus:border-accent focus:outline-none"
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

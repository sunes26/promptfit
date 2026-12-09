import { MAX_INBOX_QUERY } from "../inbox/inbox-model";
import type { MemberFilter } from "./members-model";

export function MemberSearch({ filter, query }: { filter: MemberFilter; query: string }) {
  return (
    <form method="get" action="/admin/members" role="search" className="flex items-center gap-2">
      {filter !== "all" ? <input type="hidden" name="filter" value={filter} /> : null}
      <input
        type="search"
        name="q"
        defaultValue={query}
        maxLength={MAX_INBOX_QUERY}
        aria-label="닉네임·ID 검색"
        placeholder="닉네임·ID 검색"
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

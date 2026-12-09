import type { InboxKind } from "@/lib/admin/types";
import { MAX_INBOX_QUERY, SEARCH_PLACEHOLDER } from "./inbox-model";

interface InboxSearchProps {
  readonly kind: InboxKind;
  readonly basePath: string;
  readonly query: string;
  /** 검색해도 유지할 주소 값(상태·묶어 보기). */
  readonly keep: Readonly<Record<string, string>>;
}

export function InboxSearch({ kind, basePath, query, keep }: InboxSearchProps) {
  const label = SEARCH_PLACEHOLDER[kind];
  return (
    <form method="get" action={basePath} role="search" className="flex items-center gap-2">
      {Object.entries(keep).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <input
        type="search"
        name="q"
        defaultValue={query}
        maxLength={MAX_INBOX_QUERY}
        aria-label={label}
        placeholder={label}
        className="min-h-9 w-56 rounded-full border border-border-strong bg-bg-card px-4 text-caption text-text-primary placeholder:text-text-tertiary focus:border-accent focus:outline-none"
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

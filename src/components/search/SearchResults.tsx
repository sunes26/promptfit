import { Chip } from "@/components/ui/Chip";
import { TYPE_LABEL, TYPE_ORDER, type SearchDocType, type SearchHit } from "@/lib/search/options";
import { DidYouMean } from "./DidYouMean";
import { SearchResultItem } from "./SearchResultItem";

export type TypeFilter = "all" | SearchDocType;

export interface SearchResultsProps {
  /** 사용자가 입력한 검색어 */
  query: string;
  /** 강조 표시에 쓸 검색어(동의어 포함) */
  highlight: string;
  hits: readonly SearchHit[];
  /** 오타로 보일 때 추천하는 말 */
  suggestions: readonly string[];
  filter: TypeFilter;
  onFilterChange: (next: TypeFilter) => void;
}

function countOf(hits: readonly SearchHit[], type: SearchDocType): number {
  return hits.filter((h) => h.type === type).length;
}

export function SearchResults({ query, highlight, hits, suggestions, filter, onFilterChange }: SearchResultsProps) {
  const options: ReadonlyArray<{ value: TypeFilter; label: string; count: number }> = [
    { value: "all", label: "전체", count: hits.length },
    ...TYPE_ORDER.map((t) => ({ value: t as TypeFilter, label: TYPE_LABEL[t], count: countOf(hits, t) })),
  ];
  const groups = TYPE_ORDER.filter((t) => filter === "all" || filter === t)
    .map((type) => ({ type, items: hits.filter((h) => h.type === type) }))
    .filter((g) => g.items.length > 0);
  const shown = groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <div className="mt-6">
      <h2 className="text-h3 font-bold text-text-primary">
        검색어 &apos;{query}&apos; <span aria-hidden="true">·</span> {hits.length}개
      </h2>
      <DidYouMean query={query} suggestions={suggestions} />
      <div role="group" aria-label="유형으로 좁히기" className="mt-4 flex flex-wrap gap-2">
        {options.map((o) => (
          <Chip
            key={o.value}
            selected={filter === o.value}
            disabled={o.count === 0 && o.value !== "all"}
            onClick={() => onFilterChange(o.value)}
            className="disabled:cursor-not-allowed disabled:opacity-50"
          >
            {o.label} {o.count}
          </Chip>
        ))}
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        검색 결과 {shown}개를 보여 주고 있어요.
      </p>
      <div className="mt-6 space-y-10">
        {groups.map(({ type, items }) => (
          <section key={type} aria-labelledby={`result-${type}`}>
            <h3 id={`result-${type}`} className="text-h4 font-semibold text-text-primary">
              {TYPE_LABEL[type]}
              <span className="ml-2 text-body-sm font-normal text-text-secondary">{items.length}개</span>
            </h3>
            <ul className="mt-3 divide-y divide-border-default rounded-card border border-border-default">
              {items.map((h) => (
                <SearchResultItem key={h.id} hit={h} query={highlight} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

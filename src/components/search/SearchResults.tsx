import { Chip } from "@/components/ui/Chip";
import { BOARD_PREVIEW_LIMIT, type BoardSearchState } from "@/lib/search/board-results";
import { TYPE_LABEL, TYPE_ORDER, type SearchDocType, type SearchHit } from "@/lib/search/options";
import { BoardResults } from "./BoardResults";
import { DidYouMean } from "./DidYouMean";
import { SearchMoreHelp } from "./SearchMoreHelp";
import { SearchResultItem } from "./SearchResultItem";

export type TypeFilter = "all" | SearchDocType | "board";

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
  /** 서버에서 따로 받는 게시판 결과. 쓸 수 없으면 칩과 묶음을 숨긴다. */
  board: BoardSearchState;
}

interface FilterOption {
  value: TypeFilter;
  label: string;
  disabled: boolean;
}

function countOf(hits: readonly SearchHit[], type: SearchDocType): number {
  return hits.filter((h) => h.type === type).length;
}

function boardCount(board: BoardSearchState): number {
  return board.status === "ready" ? board.total : 0;
}

/** 게시판 칩은 맨 끝(데스크톱 시안 기준). 불러오는 중에는 숫자 없이 잠근다. */
function boardOption(board: BoardSearchState): FilterOption | null {
  if (board.status === "loading") return { value: "board", label: "게시판", disabled: true };
  if (board.status !== "ready") return null;
  return { value: "board", label: `게시판 ${board.total}`, disabled: board.total === 0 };
}

export function SearchResults({
  query,
  highlight,
  hits,
  suggestions,
  filter,
  onFilterChange,
  board,
}: SearchResultsProps) {
  const total = hits.length + boardCount(board);
  const boardChip = boardOption(board);
  const options: readonly FilterOption[] = [
    { value: "all", label: `전체 ${total}`, disabled: false },
    ...TYPE_ORDER.map((t) => {
      const count = countOf(hits, t);
      return { value: t as TypeFilter, label: `${TYPE_LABEL[t]} ${count}`, disabled: count === 0 };
    }),
    ...(boardChip ? [boardChip] : []),
  ];
  // 게시판 칩을 골랐는데 게시판을 못 쓰게 되면 전체로 보여 준다.
  const active: TypeFilter = filter === "board" && !boardChip ? "all" : filter;
  const groups = TYPE_ORDER.filter((t) => active === "all" || active === t)
    .map((type) => ({ type, items: hits.filter((h) => h.type === type) }))
    .filter((g) => g.items.length > 0);
  const showBoard = active === "all" || active === "board";
  const shown = groups.reduce((n, g) => n + g.items.length, 0) + (showBoard ? Math.min(boardCount(board), BOARD_PREVIEW_LIMIT) : 0);

  return (
    <div className="mt-6">
      <h2 className="text-h4 font-bold text-text-primary">
        검색어 &apos;{query}&apos; <span aria-hidden="true">·</span> {total}개
      </h2>
      <DidYouMean query={query} suggestions={suggestions} />
      <div role="group" aria-label="유형으로 좁히기" className="mt-4 flex flex-wrap gap-2">
        {options.map((o) => (
          <Chip
            key={o.value}
            selected={active === o.value}
            disabled={o.disabled}
            onClick={() => onFilterChange(o.value)}
            className="disabled:cursor-not-allowed disabled:opacity-50"
          >
            {o.label}
          </Chip>
        ))}
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        검색 결과 {shown}개를 보여 주고 있어요.
      </p>
      <div className="mt-8 space-y-8">
        {groups.map(({ type, items }) => (
          <section key={type} aria-labelledby={`result-${type}`}>
            <h3 id={`result-${type}`} className="text-caption font-bold text-text-secondary">
              {TYPE_LABEL[type]} <span className="tabular-nums">{items.length}</span>개
            </h3>
            <ul className="mt-3 flex flex-col gap-3">
              {items.map((h) => (
                <SearchResultItem key={h.id} hit={h} query={highlight} />
              ))}
            </ul>
          </section>
        ))}
        {showBoard ? <BoardResults query={query} state={board} /> : null}
      </div>
      <SearchMoreHelp />
    </div>
  );
}

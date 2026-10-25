"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { SearchField } from "@/components/ui/SearchField";
import { track } from "@/lib/analytics";
import { runSearch, vocabularySources } from "@/lib/search/query";
import { buildVocabulary, COMMON_TERMS, suggestTerms } from "@/lib/search/typo";
import { SEARCH_AREA_MIN_HEIGHT } from "./layout-constants";
import { SearchIdle } from "./SearchIdle";
import { SearchNoResults } from "./SearchNoResults";
import { SearchResults, type TypeFilter } from "./SearchResults";
import { useResultKeys } from "./useResultKeys";
import { useSearchIndex } from "./useSearchIndex";

const TRACK_DELAY_MS = 800;

/** 주소창의 ?q= 를 바꾼다(탐색 없이 기록만 교체). */
function writeQueryToUrl(pathname: string, value: string): void {
  const next = value.trim() ? `${pathname}?q=${encodeURIComponent(value)}` : pathname;
  window.history.replaceState(window.history.state, "", next);
}

export function SearchPage() {
  const pathname = usePathname();
  const params = useSearchParams();
  const urlQuery = params.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [filter, setFilter] = useState<TypeFilter>("all");
  const { state, load } = useSearchIndex();
  const root = useRef<HTMLDivElement>(null);
  const written = useRef(urlQuery);
  const tracked = useRef("");
  const onKeyDown = useResultKeys(root);
  const trimmed = query.trim();

  useEffect(() => {
    // 링크(오타 도움말·많이 찾는 말)로 주소의 검색어가 바뀌면 입력창도 따라간다.
    if (urlQuery === written.current) return;
    written.current = urlQuery;
    setQuery(urlQuery);
    setFilter("all");
    if (urlQuery.trim()) load();
  }, [urlQuery, load]);

  useEffect(() => {
    if (urlQuery.trim()) {
      load();
      return;
    }
    root.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
    // 첫 화면에서만 실행한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onChange(value: string): void {
    load();
    setQuery(value);
    setFilter("all");
    written.current = value;
    writeQueryToUrl(pathname, value);
  }

  const run = useMemo(() => {
    if (state.status !== "ready" || !trimmed) return null;
    return runSearch(state.index, trimmed);
  }, [state, trimmed]);

  // 결과가 있어도 오타로 보이는 낱말이 있으면 "혹시 …을 찾으셨나요?"를 보여 준다.
  const suggestions = useMemo<string[]>(() => {
    if (state.status !== "ready" || !run) return [];
    const { titles, tools } = vocabularySources(state.index);
    return suggestTerms(trimmed, buildVocabulary({ titles, tools, extra: COMMON_TERMS }));
  }, [state, run, trimmed]);

  const suggestionCount = useMemo<number>(() => {
    if (state.status !== "ready" || suggestions.length === 0) return 0;
    return runSearch(state.index, suggestions[0]).hits.length;
  }, [state, suggestions]);

  useEffect(() => {
    // 입력이 멈춘 뒤 한 번만, 결과 개수만 보낸다(검색어는 보내지 않는다).
    if (!run || tracked.current === trimmed) return;
    const timer = window.setTimeout(() => {
      tracked.current = trimmed;
      track("search", { result_count: run.hits.length });
    }, TRACK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [run, trimmed]);

  return (
    <div ref={root} className="mt-6" onFocusCapture={load} onKeyDown={onKeyDown}>
      <div className="max-w-prose">
        <SearchField
          value={query}
          onChange={onChange}
          onSubmit={load}
          placeholder="강의, 가이드, 템플릿 검색"
          shortcutHint=""
        />
      </div>
      <div className={SEARCH_AREA_MIN_HEIGHT}>
        {!trimmed ? (
          <SearchIdle />
        ) : state.status === "error" ? (
          <p role="alert" className="mt-6 text-body text-pen-red">
            검색 데이터를 불러오지 못했어요. 검색창을 다시 눌러 주세요.
          </p>
        ) : !run ? (
          <p role="status" className="mt-6 text-body text-text-secondary">
            검색 중이에요.
          </p>
        ) : run.hits.length === 0 ? (
          <SearchNoResults query={trimmed} suggestions={suggestions} suggestionCount={suggestionCount} />
        ) : (
          <SearchResults
            query={trimmed}
            highlight={run.expanded}
            hits={run.hits}
            suggestions={suggestions}
            filter={filter}
            onFilterChange={setFilter}
          />
        )}
      </div>
    </div>
  );
}

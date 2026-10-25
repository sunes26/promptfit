"use client";

import MiniSearch from "minisearch";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { SearchField } from "@/components/ui/SearchField";
import { SEARCH_OPTIONS, type SearchDoc, type SearchHit } from "@/lib/search/options";
import { SearchResults } from "./SearchResults";

const INDEX_URL = "/search-index.json";
const MAX_HITS = 30;

type IndexState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; index: MiniSearch<SearchDoc> };

export function SearchPage() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const initial = params.get("q") ?? "";
  const [query, setQuery] = useState(initial);
  const [state, setState] = useState<IndexState>({ status: "idle" });
  const requested = useRef(false);

  function loadIndex(): void {
    if (requested.current) return;
    requested.current = true;
    setState({ status: "loading" });
    fetch(INDEX_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`index ${res.status}`);
        return res.text();
      })
      .then((json) => setState({ status: "ready", index: MiniSearch.loadJSON<SearchDoc>(json, SEARCH_OPTIONS) }))
      .catch(() => {
        requested.current = false;
        setState({ status: "error" });
      });
  }

  useEffect(() => {
    // 주소에 검색어가 있으면 첫 화면에서 한 번만 인덱스를 받는다.
    if (initial.trim()) loadIndex();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onChange(value: string): void {
    loadIndex();
    setQuery(value);
    const next = value.trim() ? `${pathname}?q=${encodeURIComponent(value)}` : pathname;
    router.replace(next, { scroll: false });
  }

  const hits = useMemo<SearchHit[]>(() => {
    if (state.status !== "ready" || !query.trim()) return [];
    return state.index.search(query).slice(0, MAX_HITS).map((r) => ({
      id: String(r.id),
      type: r.type,
      title: r.title,
      description: r.description,
      tools: r.tools,
      url: r.url,
    }));
  }, [state, query]);

  return (
    <div className="mt-6" onFocusCapture={loadIndex}>
      <div className="max-w-prose">
        <SearchField
          value={query}
          onChange={onChange}
          onSubmit={() => loadIndex()}
          placeholder="강의, 가이드, 템플릿 검색"
          shortcutHint=""
        />
      </div>
      {!query.trim() ? (
        <p className="mt-6 text-body text-text-secondary">찾고 싶은 낱말을 입력해 보세요. 예: 회의록, 메일, 엑셀</p>
      ) : state.status === "error" ? (
        <p role="alert" className="mt-6 text-body text-pen-red">
          검색 데이터를 불러오지 못했어요. 검색창을 다시 눌러 주세요.
        </p>
      ) : state.status !== "ready" ? (
        <p role="status" className="mt-6 text-body text-text-secondary">
          검색 중이에요.
        </p>
      ) : (
        <SearchResults query={query.trim()} hits={hits} />
      )}
    </div>
  );
}

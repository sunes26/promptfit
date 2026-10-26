"use client";

import MiniSearch from "minisearch";
import { useCallback, useRef, useState } from "react";
import { SEARCH_OPTIONS, type SearchDoc } from "@/lib/search/options";

const INDEX_URL = "/search-index.json";

export type IndexState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; index: MiniSearch<SearchDoc> };

/** 검색 인덱스를 처음 필요할 때 한 번만 내려받는다. */
export function useSearchIndex(): { state: IndexState; load: () => void } {
  const [state, setState] = useState<IndexState>({ status: "idle" });
  const requested = useRef(false);

  const load = useCallback((): void => {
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
  }, []);

  return { state, load };
}

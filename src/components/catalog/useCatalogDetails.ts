"use client";

import { useEffect, useMemo, useState } from "react";
import type { CatalogCardData, CatalogDetails, CatalogSimilar } from "@/lib/catalog/view";

export interface CatalogDetailsState {
  /** details·similar가 받아져 있으면 채워 넣은 새 객체, 아니면 그대로 */
  item: CatalogCardData | null;
  /** 받아 오기에 실패했다 */
  error: boolean;
}

interface Loaded {
  details: CatalogDetails;
  similar: CatalogSimilar[];
}

async function fetchDetails(url: string, signal: AbortSignal): Promise<Loaded> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`details ${res.status}`);
  const body = (await res.json()) as { details?: CatalogDetails; similar?: CatalogSimilar[] };
  if (!body.details) throw new Error("details missing");
  return { details: body.details, similar: body.similar ?? [] };
}

/**
 * 목록 항목에는 details·similar가 없으므로 서랍이 열릴 때 detailsUrl에서 받아 온다.
 * 받은 것은 슬러그별로 기억해 두고, 다른 항목으로 넘어가면 진행 중인 요청을 끊는다.
 */
export function useCatalogDetails(item: CatalogCardData | null, open: boolean): CatalogDetailsState {
  const [cache, setCache] = useState<Readonly<Record<string, Loaded>>>({});
  const [failed, setFailed] = useState<Readonly<Record<string, boolean>>>({});

  const slug = item?.slug ?? null;
  const url = item && !item.details ? item.detailsUrl : null;
  const cached = slug !== null && slug in cache;
  // 지금 받아 와야 하는 슬러그(없으면 null)
  const wanted = open && slug && url && !cached ? slug : null;

  // 받아 올 대상이 새로 정해지면(다시 열었거나 다른 항목에서 돌아왔을 때) 지난번 실패를 지워
  // 오류 대신 "불러오는 중"이 보이게 한다. 렌더 중에 맞추는 방식이라 깜빡임이 없다.
  const [prevWanted, setPrevWanted] = useState<string | null>(null);
  if (wanted !== prevWanted) {
    setPrevWanted(wanted);
    if (wanted && failed[wanted]) setFailed((prev) => ({ ...prev, [wanted]: false }));
  }

  useEffect(() => {
    if (!wanted || !url) return;
    const slugToLoad = wanted;
    const controller = new AbortController();
    fetchDetails(url, controller.signal)
      .then((loaded) => setCache((prev) => ({ ...prev, [slugToLoad]: loaded })))
      .catch((err: unknown) => {
        if (controller.signal.aborted || (err instanceof DOMException && err.name === "AbortError")) return;
        setFailed((prev) => ({ ...prev, [slugToLoad]: true }));
      });
    return () => controller.abort();
  }, [wanted, url]);

  const merged = useMemo(() => {
    if (!item || item.details || !cache[item.slug]) return item;
    return { ...item, ...cache[item.slug] };
  }, [item, cache]);

  return { item: merged, error: slug !== null && !cached && failed[slug] === true };
}

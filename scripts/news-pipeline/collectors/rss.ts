import type { Candidate, Collector, CollectorDeps, CollectorResult, Period } from "../types";
import { parseFeed } from "./rss-parse";
import { errorMessage } from "./shared";
import { loadSources, type Source } from "./sources";

/** sources.json의 enabled 소스를 순차로 읽는 RSS/Atom 수집기. */
export function createRssCollector(sourcesPath?: string): Collector {
  return {
    name: "rss",
    async collect(period: Period, deps: CollectorDeps): Promise<CollectorResult> {
      const loaded = loadSources(sourcesPath);
      const active: readonly Source[] = loaded.sources.filter((s) => s.enabled);
      const candidates: Candidate[] = [];
      const warnings: string[] = [...loaded.warnings];
      const collectedAt = deps.now().toISOString();

      for (const source of active) {
        try {
          const xml = await deps.http.getText(source.url, {
            headers: { Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9" },
          });
          const parsed = parseFeed(xml, source, period, collectedAt);
          candidates.push(...parsed.candidates);
          warnings.push(...parsed.warnings);
          deps.log.info(`rss ${source.name}: ${parsed.candidates.length}건`);
        } catch (e) {
          const msg = `${source.name}: 요청 실패 - ${errorMessage(e)}`;
          warnings.push(msg);
          deps.log.warn(`rss ${msg}`);
        }
      }
      if (active.length === 0) warnings.push("활성화된 RSS 소스가 없음");
      return { collector: "rss", candidates, warnings };
    },
  };
}

export const rssCollector: Collector = createRssCollector();

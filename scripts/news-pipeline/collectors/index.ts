import type { Collector } from "../types";
import { githubCollector } from "./github";
import { hackerNewsCollector } from "./hackernews";
import { manualCollector } from "./manual";
import { rssCollector } from "./rss";
import { youtubeCollector } from "./youtube";

/** CLI가 의존하는 시그니처. 순서: manual, rss, hackernews, github, youtube. */
export function createCollectors(): Collector[] {
  return [manualCollector, rssCollector, hackerNewsCollector, githubCollector, youtubeCollector];
}

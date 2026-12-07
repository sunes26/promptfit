import type { Candidate, Period } from "../../../scripts/news-pipeline/types";
import { periodForWeek } from "../../../scripts/news-pipeline/period";

export const PERIOD: Period = periodForWeek("2026-W49");
export const MID = "2026-12-01T03:00:00.000Z";

export function cand(over: Partial<Candidate> = {}): Candidate {
  return {
    source: "test",
    kind: "official",
    tier: 1,
    url: "https://example.com/a",
    title: "제목",
    summaryRaw: "",
    author: null,
    publishedAt: MID,
    collectedAt: MID,
    metrics: {},
    language: "en",
    ...over,
  };
}

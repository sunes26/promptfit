import { z } from "zod";
import type { Candidate, Collector, CollectorDeps, CollectorResult, Period } from "../types";
import { detectLanguage } from "./lang";
import { buildCandidate, errorMessage, stripHtml } from "./shared";

export const HN_KEYWORDS: readonly string[] = ["AI", "LLM", "OpenAI", "Anthropic", "Gemini", "MCP"];
export const HN_MIN_POINTS = 50;
const HITS_PER_PAGE = 50;

/** 제목에 AI 관련 단어가 단어 경계로 들어 있어야 통과한다("said"의 "ai"는 불통과). */
const AI_TITLE =
  /(?<![\p{L}\p{N}])(ai|a\.i\.|llms?|gpt(?:-?[\w.]+)?|chatgpt|claude|openai|anthropic|gemini|agents?|agentic|mcp|copilot|deepseek|mistral|llama|machine learning|neural|diffusion)(?![\p{L}\p{N}])/iu;

export function isAiTitle(title: string): boolean {
  return AI_TITLE.test(title);
}

const hitSchema = z.object({
  objectID: z.string().min(1),
  title: z.string().nullable().optional(),
  url: z.string().nullable().optional(),
  author: z.string().nullable().optional(),
  points: z.number().nullable().optional(),
  num_comments: z.number().nullable().optional(),
  created_at_i: z.number(),
  story_text: z.string().nullable().optional(),
});
const responseSchema = z.object({ hits: z.array(z.unknown()) });

export interface HnOptions {
  readonly keywords?: readonly string[];
  readonly minPoints?: number;
}

export function createHackerNewsCollector(opts: HnOptions = {}): Collector {
  const keywords = opts.keywords ?? HN_KEYWORDS;
  const minPoints = opts.minPoints ?? HN_MIN_POINTS;
  return {
    name: "hackernews",
    async collect(period: Period, deps: CollectorDeps): Promise<CollectorResult> {
      const collectedAt = deps.now().toISOString();
      const startSec = Math.floor(period.start.getTime() / 1000);
      const endSec = Math.floor(period.end.getTime() / 1000);
      const byId = new Map<string, Candidate>();
      const warnings: string[] = [];

      for (const keyword of keywords) {
        const qs = new URLSearchParams({
          tags: "story",
          query: keyword,
          numericFilters: `created_at_i>=${startSec},created_at_i<=${endSec},points>=${minPoints}`,
          hitsPerPage: String(HITS_PER_PAGE),
        });
        try {
          const body = responseSchema.safeParse(
            await deps.http.getJson(`https://hn.algolia.com/api/v1/search_by_date?${qs.toString()}`),
          );
          if (!body.success) {
            warnings.push(`hackernews "${keyword}": 응답 형식 오류`);
            continue;
          }
          body.data.hits.forEach((raw, i) => {
            const hit = hitSchema.safeParse(raw);
            if (!hit.success) {
              warnings.push(`hackernews "${keyword}"[${i}] 건너뜀: 항목 형식 오류`);
              return;
            }
            const h = hit.data;
            const title = (h.title ?? "").trim();
            if (byId.has(h.objectID) || !isAiTitle(title)) return;
            const built = buildCandidate({
              source: "hackernews",
              kind: "community",
              tier: 3,
              url: h.url?.trim() ? h.url.trim() : `https://news.ycombinator.com/item?id=${h.objectID}`,
              title,
              summaryRaw: stripHtml(h.story_text ?? ""),
              author: h.author ?? null,
              publishedAt: new Date(Math.min(Math.max(h.created_at_i, 0), 8.64e9) * 1000).toISOString(),
              collectedAt,
              metrics: { points: h.points ?? 0, comments: h.num_comments ?? 0 },
              language: detectLanguage(title, "en"),
            });
            if (built.ok) byId.set(h.objectID, built.candidate);
            else warnings.push(`hackernews ${h.objectID} 건너뜀: ${built.reason}`);
          });
        } catch (e) {
          const msg = `hackernews "${keyword}" 요청 실패 - ${errorMessage(e)}`;
          warnings.push(msg);
          deps.log.warn(msg);
        }
      }
      deps.log.info(`hackernews: ${byId.size}건`);
      return { collector: "hackernews", candidates: [...byId.values()], warnings };
    },
  };
}

export const hackerNewsCollector: Collector = createHackerNewsCollector();

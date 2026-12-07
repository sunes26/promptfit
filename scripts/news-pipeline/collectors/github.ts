import { z } from "zod";
import type { Candidate, Collector, CollectorDeps, CollectorResult, Period } from "../types";
import { detectLanguage } from "./lang";
import { buildCandidate, errorMessage, kstDate, maskSecrets, parseDate } from "./shared";

export const GITHUB_TOPICS: readonly string[] = ["llm", "ai-agent", "mcp", "generative-ai"];
export const GITHUB_MIN_STARS = 50;
const PER_PAGE = 30;

const repoSchema = z.object({
  id: z.number(),
  full_name: z.string().min(1),
  html_url: z.string().min(1),
  description: z.string().nullable().optional(),
  stargazers_count: z.number(),
  created_at: z.string(),
  owner: z.object({ login: z.string() }).loose().optional(),
});
const responseSchema = z.object({ items: z.array(z.unknown()) });

export interface GithubOptions {
  readonly topics?: readonly string[];
  readonly minStars?: number;
}

function describeFailure(e: unknown, token: string | undefined): string {
  const raw = maskSecrets(errorMessage(e), token ? [token] : []);
  return /\b(403|429)\b|rate limit/i.test(raw) ? `rate limit 또는 접근 거부(${raw}). GITHUB_TOKEN 설정을 권장` : raw;
}

export function createGithubCollector(opts: GithubOptions = {}): Collector {
  const topics = opts.topics ?? GITHUB_TOPICS;
  const minStars = opts.minStars ?? GITHUB_MIN_STARS;
  return {
    name: "github",
    async collect(period: Period, deps: CollectorDeps): Promise<CollectorResult> {
      const token = deps.env.GITHUB_TOKEN?.trim() || undefined;
      if (!token) deps.log.info("GITHUB_TOKEN이 없어 비인증으로 호출(시간당 호출 한도가 낮음)");
      const headers: Record<string, string> = {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };
      const collectedAt = deps.now().toISOString();
      const created = `${kstDate(period.start)}..${kstDate(period.end)}`;
      const byId = new Map<number, Candidate>();
      const warnings: string[] = [];

      for (const topic of topics) {
        const q = `topic:${topic} created:${created} stars:>=${minStars}`;
        const qs = new URLSearchParams({ q, sort: "stars", order: "desc", per_page: String(PER_PAGE) });
        try {
          const body = responseSchema.safeParse(
            await deps.http.getJson(`https://api.github.com/search/repositories?${qs.toString()}`, { headers }),
          );
          if (!body.success) {
            warnings.push(`github topic:${topic}: 응답 형식 오류(rate limit 메시지일 수 있음)`);
            continue;
          }
          body.data.items.forEach((raw, i) => {
            const repo = repoSchema.safeParse(raw);
            if (!repo.success) {
              warnings.push(`github topic:${topic}[${i}] 건너뜀: 항목 형식 오류`);
              return;
            }
            const r = repo.data;
            const createdAt = parseDate(r.created_at);
            if (byId.has(r.id)) return;
            if (!createdAt) {
              warnings.push(`github ${r.full_name} 건너뜀: created_at 해석 불가`);
              return;
            }
            const built = buildCandidate({
              source: "github",
              kind: "code",
              tier: 3,
              url: r.html_url,
              title: r.full_name,
              summaryRaw: r.description ?? "",
              author: r.owner?.login ?? null,
              publishedAt: createdAt.toISOString(),
              collectedAt,
              metrics: { stars: r.stargazers_count },
              language: detectLanguage(r.description ?? "", "und"),
            });
            if (built.ok) byId.set(r.id, built.candidate);
            else warnings.push(`github ${r.full_name} 건너뜀: ${built.reason}`);
          });
        } catch (e) {
          const msg = `github topic:${topic} 요청 실패 - ${describeFailure(e, token)}`;
          warnings.push(msg);
          deps.log.warn(msg);
        }
      }
      deps.log.info(`github: ${byId.size}건`);
      return { collector: "github", candidates: [...byId.values()], warnings };
    },
  };
}

export const githubCollector: Collector = createGithubCollector();

// 후보의 원문 페이지 HTML만 가져와(이미지 본문은 받지 않는다) 쓸 만한 이미지가 있는지 탐지한다.
// 네트워크는 주입된 http로만 쓰고, robots.txt는 이미지 수집과 같은 보수 원칙(불허·확인 불가는 error)을 따른다.
import type { Candidate, HttpClient, Logger } from "../types";
import { HTML_MAX_CHARS, SKIP_HOSTS } from "./collect-media";
import { extractImageUrls, extractVideoUrls } from "./extract";
import { isFetchableUrl } from "./host";
import { judgeImageUrls, staticProbe, type ImageProbe } from "./probe-rules";
import { createRobotsChecker, type RobotsChecker } from "./robots";

export const DEFAULT_PROBE_CONCURRENCY = 3;

export interface ProbeDeps {
  readonly http: HttpClient;
  readonly log: Logger;
  /** 같은 호스트 robots.txt 캐시를 여러 후보가 나눠 쓰도록 공유할 수 있다. */
  readonly robots?: RobotsChecker;
}

const errText = (e: unknown): string => (e instanceof Error ? e.message : String(e));
const failure = (reason: string): ImageProbe => ({ status: "error", urls: [], reason });

export async function probeCandidate(c: Candidate, deps: ProbeDeps): Promise<ImageProbe> {
  const known = staticProbe(c);
  if (known) return known;
  let host: string;
  try {
    host = new URL(c.url).hostname.toLowerCase();
  } catch {
    return failure("URL을 해석하지 못함");
  }
  const blocked = SKIP_HOSTS.find((s) => s.test.test(host));
  if (blocked) return { status: "none", urls: [], reason: blocked.reason };
  if (!isFetchableUrl(c.url)) return failure("공개 http(s) 호스트가 아니라 열지 않음");
  const robots = deps.robots ?? createRobotsChecker(deps.http);
  try {
    const verdict = await robots.check(c.url);
    if (!verdict.allowed) return failure(verdict.reason ?? "robots.txt 불허");
    const html = (await deps.http.getText(c.url)).slice(0, HTML_MAX_CHARS);
    return judgeImageUrls(extractImageUrls(html, c.url).map((r) => r.url), extractVideoUrls(html, c.url));
  } catch (err) {
    return failure(`페이지를 열지 못함: ${errText(err)}`);
  }
}

/** 낮은 동시성으로 후보마다 탐지한다. 후보 하나의 실패는 그 후보의 error로 격리한다. */
export async function probeCandidates(
  cands: readonly Candidate[],
  deps: ProbeDeps,
  opts: { readonly concurrency?: number } = {},
): Promise<ReadonlyMap<string, ImageProbe>> {
  const robots = deps.robots ?? createRobotsChecker(deps.http);
  const shared: ProbeDeps = { ...deps, robots };
  const limit = Math.max(1, Math.floor(opts.concurrency ?? DEFAULT_PROBE_CONCURRENCY));
  const results = new Map<string, ImageProbe>();
  let next = 0;
  async function worker(): Promise<void> {
    for (let i = next++; i < cands.length; i = next++) {
      const c = cands[i] as Candidate;
      try {
        results.set(c.url, await probeCandidate(c, shared));
      } catch (err) {
        deps.log.warn(`${c.url}: ${errText(err)}`);
        results.set(c.url, failure(`탐지 실패: ${errText(err)}`));
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, cands.length) }, worker));
  return results;
}

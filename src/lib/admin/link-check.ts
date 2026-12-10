import "server-only";

export interface LinkReport {
  readonly checked: number;
  readonly broken: readonly string[];
  /** 막힘·시간 초과 등으로 판단하지 못한 주소 수 */
  readonly unknown: number;
}

type Fetcher = (url: string, init: RequestInit) => Promise<{ status: number }>;
type Verdict = "ok" | "broken" | "unknown";

const CONCURRENCY = 20;
const TIMEOUT_MS = 6_000;
const RETRY_WITH_GET = new Set([403, 404, 405, 410, 501]);

async function probe(url: string, fetcher: Fetcher): Promise<Verdict> {
  const ask = (method: "HEAD" | "GET") => fetcher(url, { method, redirect: "follow", signal: AbortSignal.timeout(TIMEOUT_MS) });
  try {
    let { status } = await ask("HEAD");
    if (RETRY_WITH_GET.has(status)) ({ status } = await ask("GET"));
    if (status === 404 || status === 410) return "broken";
    return status < 400 ? "ok" : "unknown";
  } catch (error: unknown) {
    const code = (error as { cause?: { code?: string } } | null)?.cause?.code;
    return code === "ENOTFOUND" ? "broken" : "unknown";
  }
}

/** 원고에 적힌 주소만 확인한다(사용자 입력 주소는 받지 않는다). 404·410·없는 도메인만 '깨짐'. */
export async function checkLinks(urls: readonly string[], fetcher: Fetcher = fetch): Promise<LinkReport> {
  const queue = [...new Set(urls)];
  const total = queue.length;
  const broken: string[] = [];
  let unknown = 0;
  const worker = async () => {
    for (let url = queue.pop(); url !== undefined; url = queue.pop()) {
      const verdict = await probe(url, fetcher);
      if (verdict === "broken") broken.push(url);
      if (verdict === "unknown") unknown += 1;
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return { checked: total, broken: [...broken].sort(), unknown };
}

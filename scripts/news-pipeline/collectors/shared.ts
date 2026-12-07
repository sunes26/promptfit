import { candidateSchema, type Candidate, type Period } from "../types";

export const SUMMARY_MAX = 600;

const NAMED: Readonly<Record<string, string>> = {
  lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", mdash: "—", ndash: "–",
  rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”",
};

function decodeEntities(s: string): string {
  const decoded = s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
  return decoded.replace(/&amp;/gi, "&");
}

export function truncate(s: string, max: number): string {
  const chars = Array.from(s);
  return chars.length <= max ? s : `${chars.slice(0, max - 1).join("").trimEnd()}…`;
}

/** HTML 태그 제거 + 엔티티 복원 + 공백 정리 + 길이 컷. */
export function stripHtml(html: string, max = SUMMARY_MAX): string {
  const noBlocks = html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ");
  const noTags = noBlocks.replace(/<[^>]*>/g, " ");
  const text = decodeEntities(noTags).replace(/\s+/g, " ").trim();
  return truncate(text, max);
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/** 문자열 안의 비밀값(키·토큰)을 가린다. URL 인코딩된 형태도 가린다. */
export function maskSecrets(text: string, secrets: readonly string[]): string {
  return secrets
    .filter((s) => s.length > 0)
    .reduce((acc, s) => acc.split(s).join("***").split(encodeURIComponent(s)).join("***"), text);
}

export function parseDate(value: string): Date | null {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function inPeriod(d: Date, p: Period): boolean {
  const t = d.getTime();
  return t >= p.start.getTime() && t <= p.end.getTime();
}

/** 기간의 KST 날짜(YYYY-MM-DD). */
export function kstDate(d: Date): string {
  return new Date(d.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}

export type Built =
  | { readonly ok: true; readonly candidate: Candidate }
  | { readonly ok: false; readonly reason: string };

/** candidateSchema로 최종 검증하고 http(s) URL만 허용한다. */
export function buildCandidate(input: unknown): Built {
  const r = candidateSchema.safeParse(input);
  if (!r.success) return { ok: false, reason: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  if (!/^https?:\/\//i.test(r.data.url)) return { ok: false, reason: "url: http(s)가 아님" };
  return { ok: true, candidate: r.data };
}

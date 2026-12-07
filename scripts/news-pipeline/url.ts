// URL 정규화와 해시. 추적 파라미터를 제거해 같은 글을 같은 키로 만든다.
import { createHash } from "node:crypto";

const TRACKING_KEYS = new Set([
  "fbclid",
  "gclid",
  "dclid",
  "msclkid",
  "ref",
  "ref_src",
  "igshid",
  "source",
  "_hsenc",
  "_hsmi",
]);
const TRACKING_PREFIXES = ["utm_", "mc_"];

function isTrackingKey(key: string): boolean {
  const k = key.toLowerCase();
  return TRACKING_KEYS.has(k) || TRACKING_PREFIXES.some((p) => k.startsWith(p));
}

/** 정규화한 URL 문자열. 잘못된 URL이거나 http(s)가 아니면 null. */
export function normalizeUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (host === "") return null;
  const port = url.port ? `:${url.port}` : "";

  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : "";

  const kept = [...url.searchParams.entries()]
    .filter(([k]) => !isTrackingKey(k))
    .sort(([ak, av], [bk, bv]) => (ak === bk ? av.localeCompare(bv) : ak.localeCompare(bk)));
  const query = kept.length > 0 ? `?${new URLSearchParams(kept).toString()}` : "";

  return `${url.protocol}//${host}${port}${path}${query}`;
}

/** 정규화된 URL의 sha256 앞 16자(hex) */
export function urlHash(normalized: string): string {
  return createHash("sha256").update(normalized).digest("hex").slice(0, 16);
}

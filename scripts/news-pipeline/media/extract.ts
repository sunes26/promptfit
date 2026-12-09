// 순수 함수: 기사 HTML·URL에서 이미지 후보와 YouTube 임베드 정보를 뽑는다.
import type { MediaOrigin } from "./types";

export interface ImageRef {
  readonly url: string;
  readonly origin: Extract<MediaOrigin, "og-image" | "twitter-image">;
}

const MAX_URL_LENGTH = 2048;
const OG_KEYS = new Set(["og:image", "og:image:url", "og:image:secure_url"]);
const TWITTER_KEYS = new Set(["twitter:image", "twitter:image:src"]);

function parseAttrs(tag: string): Readonly<Record<string, string>> {
  const attrs: Record<string, string> = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  for (const m of tag.matchAll(re)) {
    const key = m[1].toLowerCase();
    if (!(key in attrs)) attrs[key] = (m[2] ?? m[3] ?? m[4] ?? "").trim();
  }
  return attrs;
}

function decodeAmp(s: string): string {
  return s.replace(/&(amp|#38|#x26);/gi, "&");
}

function absolutize(raw: string, baseUrl: string): string | null {
  const value = decodeAmp(raw).trim();
  if (value === "" || /^data:/i.test(value)) return null;
  try {
    const u = new URL(value, baseUrl);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    const href = u.toString();
    return href.length > MAX_URL_LENGTH ? null : href;
  } catch {
    return null;
  }
}

/** og:image -> twitter:image -> link[rel=image_src] 순서. 상대 URL은 절대화, http(s)만, 중복 제거. */
export function extractImageUrls(html: string, baseUrl: string): readonly ImageRef[] {
  const og: ImageRef[] = [];
  const tw: ImageRef[] = [];
  const linked: ImageRef[] = [];
  for (const m of html.matchAll(/<(meta|link)\b[^>]*>/gi)) {
    const attrs = parseAttrs(m[0]);
    if (m[1].toLowerCase() === "meta") {
      const key = (attrs.property ?? attrs.name ?? "").toLowerCase();
      const url = attrs.content ? absolutize(attrs.content, baseUrl) : null;
      if (!url) continue;
      if (OG_KEYS.has(key)) og.push({ url, origin: "og-image" });
      else if (TWITTER_KEYS.has(key)) tw.push({ url, origin: "twitter-image" });
    } else if (/\bimage_src\b/i.test(attrs.rel ?? "") && attrs.href) {
      const url = absolutize(attrs.href, baseUrl);
      // image_src는 전용 origin이 없어 og-image로 분류한다.
      if (url) linked.push({ url, origin: "og-image" });
    }
  }
  const seen = new Set<string>();
  return [...og, ...tw, ...linked].filter((r) => (seen.has(r.url) ? false : (seen.add(r.url), true)));
}

const OG_VIDEO_KEYS = new Set(["og:video", "og:video:url", "og:video:secure_url", "twitter:player:stream"]);
const VIDEO_EXTENSIONS = new Set(["mp4", "webm", "mov"]);

/** 경로 확장자가 .mp4/.webm/.mov 인 http(s) URL이면 true. 쿼리는 보지 않는다. */
export function isVideoUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const ext = /\.([a-z0-9]{2,5})$/.exec(decodeURIComponent(u.pathname).toLowerCase())?.[1];
    return ext !== undefined && VIDEO_EXTENSIONS.has(ext);
  } catch {
    return false;
  }
}

/**
 * 영상 URL 후보(영상 파일은 받지 않고 주소만 모은다). 순서: og:video 계열 -> 영상 확장자인 og:image/twitter:image
 * -> <video src>·<source src>. 상대 URL은 절대화, http(s)만, 중복 제거.
 */
export function extractVideoUrls(html: string, baseUrl: string): readonly string[] {
  const meta: string[] = [];
  const asImage: string[] = [];
  const tags: string[] = [];
  for (const m of html.matchAll(/<(meta|video|source)\b[^>]*>/gi)) {
    const attrs = parseAttrs(m[0]);
    if (m[1].toLowerCase() === "meta") {
      const key = (attrs.property ?? attrs.name ?? "").toLowerCase();
      const url = attrs.content ? absolutize(attrs.content, baseUrl) : null;
      if (url && OG_VIDEO_KEYS.has(key)) meta.push(url);
    } else {
      const url = attrs.src ? absolutize(attrs.src, baseUrl) : null;
      if (url) tags.push(url);
    }
  }
  for (const ref of extractImageUrls(html, baseUrl)) if (isVideoUrl(ref.url)) asImage.push(ref.url);
  const seen = new Set<string>();
  return [...meta, ...asImage, ...tags].filter((u) => (seen.has(u) ? false : (seen.add(u), true)));
}

export interface YoutubeEmbedInfo {
  readonly videoId: string;
  readonly embedUrl: string;
  readonly watchUrl: string;
  readonly thumbnailUrl: string;
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const YT_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "www.youtube-nocookie.com", "youtube-nocookie.com"]);

export function youtubeVideoId(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  const host = u.hostname.toLowerCase();
  const parts = u.pathname.split("/").filter(Boolean);
  let id: string | null = null;
  if (host === "youtu.be" || host === "www.youtu.be") id = parts[0] ?? null;
  else if (YT_HOSTS.has(host)) {
    if (parts[0] === "watch") id = u.searchParams.get("v");
    else if (["shorts", "embed", "live", "v"].includes(parts[0] ?? "")) id = parts[1] ?? null;
  }
  return id && VIDEO_ID.test(id) ? id : null;
}

/** 영상 파일은 받지 않는다. 공식 임베드 URL과 썸네일 참조만 만든다. */
export function youtubeEmbedInfo(url: string): YoutubeEmbedInfo | null {
  const videoId = youtubeVideoId(url);
  if (!videoId) return null;
  return {
    videoId,
    embedUrl: `https://www.youtube.com/embed/${videoId}`,
    watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  };
}

const GITHUB_RESERVED = new Set([
  "topics", "orgs", "features", "marketplace", "sponsors", "settings", "login", "about", "pricing",
  "enterprise", "collections", "trending", "explore", "search", "notifications", "pulls", "issues", "blog",
]);
const GH_NAME = /^[A-Za-z0-9_.-]{1,100}$/;

/** github.com/<owner>/<repo>[/...] 이면 소셜 미리보기 이미지 URL, 아니면 null. */
export function githubSocialImage(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol) || !/^(www\.)?github\.com$/i.test(u.hostname)) return null;
  const [owner, rawRepo] = u.pathname.split("/").filter(Boolean);
  if (!owner || !rawRepo || GITHUB_RESERVED.has(owner.toLowerCase())) return null;
  const repo = rawRepo.replace(/\.git$/, "");
  if (!GH_NAME.test(owner) || !GH_NAME.test(repo)) return null;
  return `https://opengraph.githubassets.com/1/${owner}/${repo}`;
}

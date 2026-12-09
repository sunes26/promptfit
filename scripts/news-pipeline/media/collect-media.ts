// 주간 리포트의 후보 목록(shortlist, 옛 형식은 top) 항목마다 이미지(다운로드)와 영상(임베드 정보만)을 모아 manifest를 만든다.
// 영상 파일은 절대 내려받지 않는다. 모든 항목은 licenseStatus="unverified"로 시작한다.
import { reportRows, type MediaReportInput } from "./report-rows";
import type { Candidate } from "../types";
import { downloadImage } from "./download";
import { extractImageUrls, githubSocialImage, youtubeEmbedInfo } from "./extract";
import { createRobotsChecker, type RobotsChecker } from "./robots";
import {
  LICENSE_NOTICE,
  mediaManifestSchema,
  type MediaConfig,
  type MediaDeps,
  type MediaItem,
  type MediaManifest,
  type MediaOrigin,
} from "./types";

export const HTML_MAX_CHARS = 1_000_000;
export const DEFAULT_MEDIA_CONFIG: MediaConfig = { maxImagesPerCandidate: 1 };
const LICENSE_NOTE = "라이선스 미확인. 출처 표기는 라이선스가 아니므로 에디터가 확인해 approved로 바꾸기 전에는 발행 금지.";
export const SKIP_HOSTS: readonly { readonly test: RegExp; readonly reason: string }[] = [
  { test: /^news\.ycombinator\.com$/, reason: "해커뉴스 자체 페이지(원문 아님)" },
  { test: /(^|\.)reddit\.com$|^redd\.it$/, reason: "reddit 게시물(원문 아님)" },
];

interface Ref {
  readonly url: string;
  readonly origin: MediaOrigin;
}

export interface Outcome {
  readonly items: readonly MediaItem[];
  readonly skipped: readonly { readonly url: string; readonly reason: string }[];
}

const empty: Outcome = { items: [], skipped: [] };
const join = (a: Outcome, b: Outcome): Outcome => ({
  items: [...a.items, ...b.items],
  skipped: [...a.skipped, ...b.skipped],
});
const skip = (url: string, reason: string): Outcome => ({ items: [], skipped: [{ url, reason }] });
const errText = (e: unknown): string => (e instanceof Error ? e.message : String(e));

function creditOf(c: Candidate): string {
  return c.source === "hackernews" ? new URL(c.url).hostname.replace(/^www\./, "") : c.source;
}

function baseItem(c: Candidate, deps: MediaDeps) {
  return {
    candidateUrl: c.url,
    credit: creditOf(c),
    creditUrl: c.url,
    licenseStatus: "unverified" as const,
    licenseNote: LICENSE_NOTE,
    fetchedAt: deps.now().toISOString(),
    ...(c.imageSource ? { imageSource: c.imageSource } : {}),
  };
}

async function fetchImage(
  c: Candidate,
  ref: Ref,
  deps: MediaDeps,
  robots: RobotsChecker,
): Promise<Outcome> {
  const verdict = await robots.check(ref.url);
  if (!verdict.allowed) return skip(ref.url, verdict.reason ?? "robots.txt 불허");
  const res = await downloadImage(ref.url, deps.binary, deps.dir);
  if (!res.ok) return skip(ref.url, res.reason);
  const { localPath, sha256, bytes, contentType, width, height } = res.image;
  const item: MediaItem = {
    ...baseItem(c, deps),
    kind: "image",
    sourceUrl: ref.url,
    origin: ref.origin,
    localPath,
    sha256,
    bytes,
    contentType,
    ...(width && height ? { width, height } : {}),
  };
  return { items: [item], skipped: [] };
}

/** 후보당 최대 maxImages장. 앞 후보가 실패하면 다음 후보 이미지를 시도한다. */
async function firstImages(
  c: Candidate,
  refs: readonly Ref[],
  max: number,
  deps: MediaDeps,
  robots: RobotsChecker,
): Promise<Outcome> {
  let acc = empty;
  for (const ref of refs) {
    if (acc.items.length >= max) break;
    acc = join(acc, await fetchImage(c, ref, deps, robots));
  }
  return acc;
}

async function youtubeOutcome(c: Candidate, info: NonNullable<ReturnType<typeof youtubeEmbedInfo>>, deps: MediaDeps, robots: RobotsChecker): Promise<Outcome> {
  const embed: MediaItem = {
    ...baseItem(c, deps),
    kind: "video-embed",
    sourceUrl: info.watchUrl,
    origin: "youtube-embed",
    video: { videoId: info.videoId, embedUrl: info.embedUrl, watchUrl: info.watchUrl, title: c.title, channel: c.author },
  };
  const thumb = await fetchImage(c, { url: info.thumbnailUrl, origin: "youtube-thumbnail" }, deps, robots);
  return join({ items: [embed], skipped: [] }, thumb);
}

async function articleOutcome(c: Candidate, cfg: MediaConfig, deps: MediaDeps, robots: RobotsChecker): Promise<Outcome> {
  const page = await robots.check(c.url);
  if (!page.allowed) return skip(c.url, page.reason ?? "robots.txt 불허");
  const html = (await deps.http.getText(c.url)).slice(0, HTML_MAX_CHARS);
  const refs = extractImageUrls(html, c.url);
  if (refs.length === 0) return skip(c.url, "og:image 등 이미지 후보 없음");
  const got = await firstImages(c, refs, cfg.maxImagesPerCandidate, deps, robots);
  return got.items.length === 0 && got.skipped.length === 0 ? skip(c.url, "이미지 후보 없음") : got;
}

/** 에디터가 지정한 imageUrl: 페이지 파싱 없이 이것만 받는다. 실패하면 사유를 남기고 다른 이미지로 대체하지 않는다. */
async function manualImageOutcome(c: Candidate, url: string, deps: MediaDeps, robots: RobotsChecker): Promise<Outcome> {
  const got = await fetchImage(c, { url, origin: "manual-image" }, deps, robots);
  return {
    items: got.items,
    skipped: got.skipped.map((s) => ({ url: s.url, reason: `수동 imageUrl 건너뜀: ${s.reason}` })),
  };
}

async function candidateOutcome(c: Candidate, cfg: MediaConfig, deps: MediaDeps, robots: RobotsChecker): Promise<Outcome> {
  if (c.imageUrl) return manualImageOutcome(c, c.imageUrl, deps, robots);
  const host = new URL(c.url).hostname.toLowerCase();
  const blocked = SKIP_HOSTS.find((s) => s.test.test(host));
  if (blocked) return skip(c.url, blocked.reason);
  const yt = youtubeEmbedInfo(c.url);
  if (yt) return youtubeOutcome(c, yt, deps, robots);
  const gh = githubSocialImage(c.url);
  if (gh) return firstImages(c, [{ url: gh, origin: "github-social" }], cfg.maxImagesPerCandidate, deps, robots);
  return articleOutcome(c, cfg, deps, robots);
}


/** 후보 단위로 실패를 격리하고, 입력 리포트는 변경하지 않으며, 새 manifest를 돌려준다. */
export async function collectMedia(
  report: MediaReportInput,
  deps: MediaDeps,
  cfg: MediaConfig = DEFAULT_MEDIA_CONFIG,
): Promise<MediaManifest> {
  const robots = createRobotsChecker(deps.http);
  let acc = empty;
  const rows = reportRows(report);
  for (const row of rows.slice(0, cfg.top ?? rows.length)) {
    const c = row.candidate;
    try {
      acc = join(acc, await candidateOutcome(c, cfg, deps, robots));
    } catch (err) {
      deps.log.warn(`${c.url}: ${errText(err)}`);
      acc = join(acc, skip(c.url, `처리 실패: ${errText(err)}`));
    }
  }
  return mediaManifestSchema.parse({
    weekKey: report.weekKey,
    generatedAt: deps.now().toISOString(),
    licenseNotice: LICENSE_NOTICE,
    items: acc.items,
    skipped: acc.skipped,
  });
}

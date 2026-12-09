// 이미지 탐지의 순수 규칙(네트워크 없음): 정보성 없는 이미지 URL 제외, 탐지 결과 타입, 정적 판정.
// 제목만 얹은 표지·스톡 사진 여부는 기계가 판정할 수 없다. 그 판단은 에디터 몫이다.
import { z } from "zod";
import type { Candidate } from "../types";
import { githubSocialImage, isVideoUrl, youtubeEmbedInfo } from "./extract";

export const MAX_PROBE_URLS = 5;
export const MAX_PROBE_VIDEO_URLS = 5;

export const imageProbeSchema = z.object({
  /**
   * found: 정보성 이미지 후보 1개 이상 / video-only: 쓸 만한 이미지는 없지만 영상 URL이 1개 이상(에디터가 영상 한 장면을 캡처해 쓸 수 있음)
   * / none: 이미지도 영상도 없음(또는 이미지 후보가 전부 제외) / error: 페이지를 못 열었음
   */
  status: z.enum(["found", "video-only", "none", "error"]),
  urls: z.array(z.string()),
  /** video-only일 때의 영상 URL(최대 5개). 옛 보고서에는 없다 */
  videoUrls: z.array(z.string()).optional(),
  reason: z.string(),
});
export type ImageProbe = z.infer<typeof imageProbeSchema>;

/** 후보 목록(원본 후보 입력) -> URL을 키로 한 탐지 결과. 입력을 바꾸지 않는다. */
export type ProbeFn = (cands: readonly Candidate[]) => Promise<ReadonlyMap<string, ImageProbe>>;

const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp", "gif", "avif"]);
const NON_INFORMATIVE = /(^|[^a-z])(favicons?|logos?|icons?|avatars?|sprites?|pixels?|tracking)([^a-z]|$)/;
const ONE_BY_ONE = /(^|[^0-9])1x1([^0-9]|$)/;

/** 제외 사유(통과하면 null). 기계가 판정 가능한 것만 본다. */
export function exclusionReason(url: string): string | null {
  if (/^data:/i.test(url)) return "data URI";
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return "URL 해석 불가";
  }
  const path = decodeURIComponent(u.pathname).toLowerCase();
  const ext = /\.([a-z0-9]{2,5})$/.exec(path)?.[1];
  if (ext === "svg") return "svg";
  if (ext && !IMAGE_EXTENSIONS.has(ext)) return `이미지가 아닌 확장자(.${ext})`;
  const target = `${path}${u.search.toLowerCase()}`;
  if (NON_INFORMATIVE.test(target)) return "로고·아이콘·트래킹류 URL";
  if (ONE_BY_ONE.test(target) || /[?&](w|width)=1(&|$)/.test(u.search.toLowerCase())) return "1x1 트래킹 이미지";
  return null;
}

export function filterInformativeUrls(urls: readonly string[]): { kept: string[]; excluded: string[] } {
  const kept: string[] = [];
  const excluded: string[] = [];
  for (const url of urls) (exclusionReason(url) === null ? kept : excluded).push(url);
  return { kept, excluded };
}

/**
 * 페이지에서 뽑은 이미지 후보 URL(과 영상 URL) 목록을 found/video-only/none으로 판정한다.
 * 이미지 후보 중 영상 확장자인 것(og:image가 mp4 등)은 영상 URL로 옮겨 센다.
 */
export function judgeImageUrls(urls: readonly string[], videoUrls: readonly string[] = []): ImageProbe {
  const { kept, excluded } = filterInformativeUrls(urls);
  if (kept.length > 0) {
    return { status: "found", urls: kept.slice(0, MAX_PROBE_URLS), reason: `이미지 후보 ${kept.length}개` };
  }
  const videos = [...new Set([...videoUrls, ...urls.filter(isVideoUrl)])];
  if (videos.length > 0) {
    return {
      status: "video-only",
      urls: [],
      videoUrls: videos.slice(0, MAX_PROBE_VIDEO_URLS),
      reason: `쓸 만한 이미지 없음, 영상 ${videos.length}개(한 장면 캡처 필요)`,
    };
  }
  return {
    status: "none",
    urls: [],
    reason: excluded.length > 0 ? `후보 ${excluded.length}개가 모두 제외 대상(svg·로고·아이콘 등)` : "og:image 등 이미지 후보 없음",
  };
}

/** 페이지를 열지 않아도 정해지는 경우(수동 imageUrl, YouTube, GitHub). 아니면 null. */
export function staticProbe(c: Candidate): ImageProbe | null {
  if (c.imageUrl) return { status: "found", urls: [c.imageUrl], reason: "manual-imageUrl" };
  const yt = youtubeEmbedInfo(c.url);
  if (yt) return { status: "found", urls: [yt.thumbnailUrl], reason: "youtube-thumbnail" };
  const gh = githubSocialImage(c.url);
  if (gh) return { status: "found", urls: [gh], reason: "github-social" };
  return null;
}

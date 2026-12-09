// 소식 미디어(이미지·영상 임베드) 수집 계약.
// 중요: 출처(credit) 표기는 라이선스가 아니다. 모든 항목은 licenseStatus="unverified"로 기록되며,
// 에디터가 라이선스를 확인해 manifest에서 "approved"로 바꾸기 전에는 발행에 쓰면 안 된다.
import { z } from "zod";
import type { HttpClient, Logger } from "../types";

export const MEDIA_ORIGINS = [
  "rss-enclosure",
  "media-thumbnail",
  "og-image",
  "twitter-image",
  "youtube-thumbnail",
  "github-social",
  "youtube-embed",
  /** 에디터가 manual JSON의 imageUrl로 지정한 이미지 */
  "manual-image",
] as const;
export type MediaOrigin = (typeof MEDIA_ORIGINS)[number];

export const LICENSE_STATUSES = ["unverified", "approved", "rejected"] as const;
export type LicenseStatus = (typeof LICENSE_STATUSES)[number];

export const LICENSE_NOTICE =
  "모든 미디어는 licenseStatus=unverified 입니다. 발행 전 에디터가 라이선스를 확인해 manifest에서 approved로 바꿔야 합니다.";

/** localPath는 해시 파일명만 허용한다(경로 조작 방지). */
const LOCAL_PATH = /^[0-9a-f]{16}\.(png|jpg|webp|gif|avif)$/;

const videoSchema = z.object({
  videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
  embedUrl: z.url(), // https://www.youtube.com/embed/ID (영상 파일은 받지 않는다)
  watchUrl: z.url(),
  title: z.string(),
  channel: z.string().nullable(),
});

export const mediaItemSchema = z
  .object({
    candidateUrl: z.url(), // 이 미디어가 붙는 소식 후보의 URL
    kind: z.enum(["image", "video-embed"]),
    sourceUrl: z.url(), // 원본 이미지 또는 영상 URL
    /** 이미지만. out/media/<weekKey>/ 기준 상대 경로(해시 파일명) */
    localPath: z.string().regex(LOCAL_PATH).optional(),
    sha256: z.string().regex(/^[0-9a-f]{64}$/).optional(),
    bytes: z.number().int().nonnegative().optional(),
    contentType: z.string().optional(),
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
    credit: z.string().min(1), // 예: "OpenAI News"
    creditUrl: z.url(), // 기사 URL
    /** 기본 unverified. 에디터가 라이선스 확인 후 approved로 바꾸기 전에는 발행 금지. */
    licenseStatus: z.enum(LICENSE_STATUSES).default("unverified"),
    licenseNote: z.string(),
    fetchedAt: z.string(),
    origin: z.enum(MEDIA_ORIGINS),
    /** 에디터가 지정한 imageUrl의 출처 한 줄(예: "회사 보도자료 페이지") */
    imageSource: z.string().min(1).optional(),
    /** video-embed만. YouTube 공식 임베드 정보 */
    video: videoSchema.optional(),
  })
  .superRefine((item, ctx) => {
    const need = (ok: boolean, path: string, msg: string) => {
      if (!ok) ctx.addIssue({ code: "custom", path: [path], message: msg });
    };
    if (item.kind === "image") {
      need(item.localPath !== undefined, "localPath", "image에는 localPath가 필요합니다");
      need(item.sha256 !== undefined, "sha256", "image에는 sha256이 필요합니다");
      need(item.bytes !== undefined, "bytes", "image에는 bytes가 필요합니다");
      need(item.contentType !== undefined, "contentType", "image에는 contentType이 필요합니다");
    } else {
      need(item.video !== undefined, "video", "video-embed에는 video가 필요합니다");
      need(item.localPath === undefined, "localPath", "video-embed는 파일을 저장하지 않습니다");
    }
  });
export type MediaItem = z.infer<typeof mediaItemSchema>;

export const mediaManifestSchema = z.object({
  weekKey: z.string().regex(/^\d{4}-W\d{2}$/),
  generatedAt: z.string(),
  /** 발행 전 라이선스 확인 경고문 */
  licenseNotice: z.string().default(LICENSE_NOTICE),
  items: z.array(mediaItemSchema),
  skipped: z.array(z.object({ url: z.string(), reason: z.string() })),
});
export type MediaManifest = z.infer<typeof mediaManifestSchema>;

export interface BinaryResponse {
  readonly bytes: Uint8Array;
  readonly contentType: string | null;
}

/** 이미지 바이너리를 받는 유일한 통로. 테스트에서는 가짜로 바꾼다. */
export interface BinaryHttpClient {
  getBinary(url: string): Promise<BinaryResponse>;
}

export interface MediaDeps {
  readonly http: HttpClient;
  readonly binary: BinaryHttpClient;
  readonly log: Logger;
  readonly now: () => Date;
  /** 이미지를 저장할 디렉터리(<out>/media/<weekKey>[.dryrun]). 절대 경로 */
  readonly dir: string;
}

export interface MediaConfig {
  /** 처리할 후보 수 상한. 없으면 입력 보고서의 항목 전부 */
  readonly top?: number;
  readonly maxImagesPerCandidate: number;
}

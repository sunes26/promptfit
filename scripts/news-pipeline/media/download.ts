// 이미지 다운로드·검증·저장. 파일명은 해시로만 만들어 경로 조작을 막고, 같은 해시는 다시 쓰지 않는다.
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { isFetchableUrl } from "./host";
import { inspectImage } from "./image-info";
import type { BinaryHttpClient } from "./types";

export { isPublicHost } from "./host";

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export interface DownloadedImage {
  readonly localPath: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly contentType: string;
  readonly width?: number;
  readonly height?: number;
  /** 같은 해시 파일이 이미 있어 다시 쓰지 않았다 */
  readonly deduped: boolean;
}

export type DownloadResult =
  | { readonly ok: true; readonly image: DownloadedImage }
  | { readonly ok: false; readonly reason: string };

const fail = (reason: string): DownloadResult => ({ ok: false, reason });

function declaredBase(contentType: string | null): string | null {
  return contentType ? (contentType.split(";")[0] ?? "").trim().toLowerCase() : null;
}

export async function downloadImage(
  url: string,
  client: BinaryHttpClient,
  dir: string,
  maxBytes: number = MAX_IMAGE_BYTES,
): Promise<DownloadResult> {
  if (!isFetchableUrl(url)) return fail("허용되지 않는 주소(비공개 호스트 또는 http(s) 아님)");
  let res;
  try {
    res = await client.getBinary(url);
  } catch (err) {
    return fail(`다운로드 실패: ${err instanceof Error ? err.message : String(err)}`);
  }
  if (res.bytes.byteLength === 0) return fail("빈 응답");
  if (res.bytes.byteLength > maxBytes) return fail(`크기 초과(최대 ${maxBytes}바이트)`);
  const declared = declaredBase(res.contentType);
  if (declared === "image/svg+xml") return fail("SVG는 허용하지 않음");
  if (declared && !declared.startsWith("image/") && declared !== "application/octet-stream" && declared !== "binary/octet-stream") {
    return fail(`이미지가 아닌 Content-Type: ${declared}`);
  }
  const info = inspectImage(res.bytes);
  if (!info) return fail(`이미지 형식이 아님(매직 바이트 불일치, Content-Type=${declared ?? "없음"})`);

  const sha256 = createHash("sha256").update(res.bytes).digest("hex");
  const localPath = `${sha256.slice(0, 16)}.${info.ext}`;
  const target = path.join(dir, localPath);
  let deduped = false;
  try {
    await mkdir(dir, { recursive: true });
    await writeFile(target, res.bytes, { flag: "wx" });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "EEXIST") deduped = true;
    else return fail(`파일 쓰기 실패: ${err instanceof Error ? err.message : String(err)}`);
  }
  return {
    ok: true,
    image: {
      localPath,
      sha256,
      bytes: res.bytes.byteLength,
      contentType: info.contentType,
      ...(info.width && info.height ? { width: info.width, height: info.height } : {}),
      deduped,
    },
  };
}

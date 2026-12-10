import "server-only";

import sharp from "sharp";
import type { BoardImageExt } from "./image-format";

export const MAX_INPUT_PIXELS = 40_000_000;
export const MAX_EDGE = 2048;

/**
 * 사진을 다시 인코딩한다: 회전 정보를 적용하고 긴 변을 2048px 안으로 줄인다(키우지 않는다).
 * sharp는 metadata를 기본으로 버리므로 EXIF·GPS 같은 위치 정보가 결과에 남지 않는다(withMetadata를 쓰지 않는 것이 목적).
 */
export async function reencodeBoardImage(input: Buffer, ext: BoardImageExt): Promise<Buffer> {
  const pipeline = sharp(input, { animated: ext === "gif", limitInputPixels: MAX_INPUT_PIXELS })
    .rotate()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true });
  switch (ext) {
    case "jpg":
      return pipeline.jpeg({ quality: 85 }).toBuffer();
    case "webp":
      return pipeline.webp({ quality: 85 }).toBuffer();
    case "png":
      return pipeline.png().toBuffer();
    case "gif":
      return pipeline.gif().toBuffer();
  }
}

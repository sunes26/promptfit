/**
 * 올리기 전에 브라우저에서 사진을 줄인다(요즘 폰 사진은 4MB를 자주 넘는다).
 * 긴 변을 2048px 안으로 줄이고(서버의 재인코딩 기준과 같다), 그래도 4MB를 넘으면 품질을 조금씩 낮춘다.
 * GIF는 움직임이 사라지므로 건드리지 않는다. 줄일 수 없는 환경(디코딩 실패 등)이면 원본을 그대로 돌려준다.
 * 서버는 받은 파일을 다시 검사·재인코딩(EXIF 제거)하므로 여기서는 크기만 맞춘다.
 */
import { BOARD_IMAGE_MAX_BYTES } from "./image-format";

export const SHRINK_MAX_EDGE = 2048;
const QUALITIES = [0.85, 0.75, 0.65] as const;

interface Decoded {
  readonly width: number;
  readonly height: number;
  readonly source: CanvasImageSource;
  close(): void;
}

async function decode(file: File): Promise<Decoded | null> {
  if (typeof createImageBitmap !== "function") return null;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { width: bitmap.width, height: bitmap.height, source: bitmap, close: () => bitmap.close() };
  } catch {
    return null;
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), type, quality);
    } catch {
      resolve(null);
    }
  });
}

function renamed(name: string, type: string): string {
  const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  const base = name.replace(/\.[^.]+$/, "") || "image";
  return `${base}.${ext}`;
}

/** 4MB·2048px 안으로 맞춘 파일. 맞출 수 없으면 원본(호출한 쪽이 크기를 다시 확인한다). */
export async function shrinkForUpload(file: File, maxBytes: number = BOARD_IMAGE_MAX_BYTES): Promise<File> {
  if (file.type === "image/gif") return file;
  const decoded = await decode(file);
  if (!decoded) return file;
  try {
    const scale = Math.min(1, SHRINK_MAX_EDGE / Math.max(decoded.width, decoded.height));
    if (scale === 1 && file.size <= maxBytes) return file;

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(decoded.width * scale));
    canvas.height = Math.max(1, Math.round(decoded.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(decoded.source, 0, 0, canvas.width, canvas.height);

    // PNG는 투명도를 지키려고 먼저 PNG로, 그래도 크면 WebP(투명도 유지)로 낮춘다. JPEG·WebP는 같은 형식으로 품질을 낮춘다.
    const types = file.type === "image/png" ? ["image/png", "image/webp"] : [file.type];
    for (const type of types) {
      const qualities = type === "image/png" ? [undefined] : QUALITIES;
      for (const quality of qualities) {
        const blob = await toBlob(canvas, type, quality);
        // 브라우저가 형식을 지원하지 않으면 PNG로 돌려준다. 그 경우는 쓰지 않는다.
        if (blob && blob.type === type && blob.size <= maxBytes) {
          return new File([blob], renamed(file.name, type), { type, lastModified: file.lastModified });
        }
      }
    }
    return file;
  } finally {
    decoded.close();
  }
}

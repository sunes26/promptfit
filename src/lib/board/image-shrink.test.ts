// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SHRINK_MAX_EDGE, shrinkForUpload } from "./image-shrink";

const MB = 1024 * 1024;

function file(name: string, type: string, bytes: number): File {
  return new File([new Uint8Array(bytes)], name, { type });
}

interface CanvasStub {
  readonly drawImage: ReturnType<typeof vi.fn>;
  readonly calls: Array<{ type: string; quality: number | undefined }>;
  sizes: Record<string, number>;
  width: number;
  height: number;
}

let canvas: CanvasStub;
let close: ReturnType<typeof vi.fn>;

function stubBitmap(width: number, height: number): void {
  close = vi.fn();
  vi.stubGlobal(
    "createImageBitmap",
    vi.fn(async () => ({ width, height, close })),
  );
}

beforeEach(() => {
  canvas = { drawImage: vi.fn(), calls: [], sizes: {}, width: 0, height: 0 };
  const realCreate = document.createElement.bind(document);
  vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
    if (tag !== "canvas") return realCreate(tag);
    const el = {
      set width(v: number) {
        canvas.width = v;
      },
      get width() {
        return canvas.width;
      },
      set height(v: number) {
        canvas.height = v;
      },
      get height() {
        return canvas.height;
      },
      getContext: () => ({ drawImage: canvas.drawImage }),
      toBlob: (cb: (b: Blob | null) => void, type: string, quality?: number) => {
        canvas.calls.push({ type, quality });
        const key = `${type}@${quality ?? "-"}`;
        cb(new Blob([new Uint8Array(canvas.sizes[key] ?? 1000)], { type }));
      },
    };
    return el as unknown as HTMLElement;
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("shrinkForUpload", () => {
  it("GIF는 움직임을 지키려고 그대로 둔다", async () => {
    stubBitmap(4000, 3000);
    const gif = file("a.gif", "image/gif", 6 * MB);
    expect(await shrinkForUpload(gif)).toBe(gif);
    expect(canvas.calls).toHaveLength(0);
  });

  it("작고 가벼운 사진은 그대로 보낸다", async () => {
    stubBitmap(1200, 800);
    const jpg = file("a.jpg", "image/jpeg", 1 * MB);
    expect(await shrinkForUpload(jpg)).toBe(jpg);
    expect(close).toHaveBeenCalled();
  });

  it("큰 폰 사진은 긴 변 2048px로 줄여 같은 형식으로 보낸다", async () => {
    stubBitmap(4032, 3024);
    const out = await shrinkForUpload(file("IMG_1.JPG", "image/jpeg", 6 * MB));
    expect(canvas.width).toBe(SHRINK_MAX_EDGE);
    expect(canvas.height).toBe(1536);
    expect(out.type).toBe("image/jpeg");
    expect(out.name).toBe("IMG_1.jpg");
    expect(out.size).toBeLessThanOrEqual(4 * MB);
    expect(canvas.calls[0]).toEqual({ type: "image/jpeg", quality: 0.85 });
  });

  it("줄여도 크면 품질을 낮춰 다시 만든다", async () => {
    stubBitmap(3000, 3000);
    canvas.sizes["image/jpeg@0.85"] = 5 * MB;
    const out = await shrinkForUpload(file("a.jpg", "image/jpeg", 8 * MB));
    expect(canvas.calls.map((c) => c.quality)).toEqual([0.85, 0.75]);
    expect(out.size).toBeLessThanOrEqual(4 * MB);
  });

  it("PNG는 PNG로 먼저, 그래도 크면 투명도를 지키는 WebP로 바꾼다", async () => {
    stubBitmap(3000, 2000);
    canvas.sizes["image/png@-"] = 9 * MB;
    const out = await shrinkForUpload(file("shot.png", "image/png", 9 * MB));
    expect(canvas.calls.map((c) => c.type)).toEqual(["image/png", "image/webp"]);
    expect(out.type).toBe("image/webp");
    expect(out.name).toBe("shot.webp");
  });

  it("어떻게 해도 4MB 아래로 못 만들면 원본을 돌려준다(호출한 쪽이 안내)", async () => {
    stubBitmap(3000, 3000);
    for (const q of [0.85, 0.75, 0.65]) canvas.sizes[`image/webp@${q}`] = 5 * MB;
    const webp = file("a.webp", "image/webp", 7 * MB);
    expect(await shrinkForUpload(webp)).toBe(webp);
  });

  it("디코딩할 수 없거나 createImageBitmap이 없으면 원본을 돌려준다", async () => {
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(async () => Promise.reject(new Error("bad"))),
    );
    const broken = file("a.jpg", "image/jpeg", 6 * MB);
    expect(await shrinkForUpload(broken)).toBe(broken);
    vi.stubGlobal("createImageBitmap", undefined);
    expect(await shrinkForUpload(broken)).toBe(broken);
  });
});

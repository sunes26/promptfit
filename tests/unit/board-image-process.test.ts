// @vitest-environment node
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { detectImageExt } from "@/lib/board/image-format";
import { MAX_INPUT_PIXELS, reencodeBoardImage } from "@/lib/board/image-process";

async function jpegWithExif(width: number, height: number): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: "#3366cc" } })
    .withExif({ IFD0: { Copyright: "secret-owner" }, IFD3: { GPSLatitudeRef: "N" } })
    .jpeg()
    .toBuffer();
}

describe("reencodeBoardImage (실제 sharp)", () => {
  it("EXIF·GPS를 지우고 긴 변을 2048px 안으로 줄인다", async () => {
    const input = await jpegWithExif(3000, 100);
    expect((await sharp(input).metadata()).exif).toBeDefined();

    const output = await reencodeBoardImage(input, "jpg");
    const meta = await sharp(output).metadata();
    expect(meta.exif).toBeUndefined();
    expect(meta.width).toBe(2048);
    expect(detectImageExt(output)).toBe("jpg");
    expect(output.includes(Buffer.from("secret-owner"))).toBe(false);
  });

  it("작은 사진은 키우지 않는다", async () => {
    const output = await reencodeBoardImage(await jpegWithExif(64, 32), "jpg");
    const meta = await sharp(output).metadata();
    expect([meta.width, meta.height]).toEqual([64, 32]);
  });

  it("png·webp도 원래 형식으로 내보낸다", async () => {
    const base = { create: { width: 40, height: 40, channels: 3 as const, background: "#fff" } };
    expect(detectImageExt(await reencodeBoardImage(await sharp(base).png().toBuffer(), "png"))).toBe("png");
    expect(detectImageExt(await reencodeBoardImage(await sharp(base).webp().toBuffer(), "webp"))).toBe(
      "webp",
    );
  });

  it("손상된 파일은 오류를 던진다", async () => {
    const broken = Buffer.concat([
      Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
      Buffer.from("not really a jpeg at all"),
    ]);
    await expect(reencodeBoardImage(broken, "jpg")).rejects.toThrow();
  });

  it("픽셀 수가 한도를 넘는 사진(디코딩 폭탄)은 거부한다", async () => {
    const side = Math.ceil(Math.sqrt(MAX_INPUT_PIXELS)) + 10;
    const bomb = await sharp({ create: { width: side, height: side, channels: 3, background: "#000" } })
      .png({ compressionLevel: 9 })
      .toBuffer();
    await expect(reencodeBoardImage(bomb, "png")).rejects.toThrow(/pixel/i);
  });

  it("애니메이션 GIF는 재인코딩 뒤에도 프레임 수가 유지된다", async () => {
    const width = 16;
    const height = 16;
    const frame = (value: number) => Buffer.alloc(width * height * 3, value);
    const input = await sharp(Buffer.concat([frame(0), frame(255)]), {
      raw: { width, height: height * 2, channels: 3, pageHeight: height },
    })
      .gif({ delay: [100, 100], loop: 0 })
      .toBuffer();
    expect((await sharp(input, { animated: true }).metadata()).pages).toBe(2);

    const output = await reencodeBoardImage(input, "gif");
    const meta = await sharp(output, { animated: true }).metadata();
    expect(meta.pages).toBe(2);
    expect(detectImageExt(output)).toBe("gif");
  });
});

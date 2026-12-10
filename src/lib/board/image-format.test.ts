import { describe, expect, it } from "vitest";
import {
  boardImageUrl,
  countBodyImages,
  detectImageExt,
  parseBoardImageFileName,
  parseImageLine,
} from "./image-format";

const ID = "123e4567-e89b-42d3-a456-426614174000";
const ID2 = "223e4567-e89b-42d3-a456-426614174000";

const bytes = (...values: number[]) => new Uint8Array(values);
const ascii = (text: string) => Array.from(text, (c) => c.charCodeAt(0));

describe("detectImageExt (매직 바이트)", () => {
  it("JPEG, PNG, GIF87a/89a, WEBP를 알아본다", () => {
    expect(detectImageExt(bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0))).toBe("jpg");
    expect(detectImageExt(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))).toBe("png");
    expect(detectImageExt(bytes(...ascii("GIF87a"), 1, 0))).toBe("gif");
    expect(detectImageExt(bytes(...ascii("GIF89a"), 1, 0))).toBe("gif");
    expect(detectImageExt(bytes(...ascii("RIFF"), 1, 2, 3, 4, ...ascii("WEBPVP8 ")))).toBe("webp");
  });

  it("모르는 형식·비슷하지만 다른 머리는 null", () => {
    expect(detectImageExt(bytes())).toBeNull();
    expect(detectImageExt(bytes(0xff, 0xd8))).toBeNull();
    expect(detectImageExt(bytes(0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0))).toBeNull();
    expect(detectImageExt(bytes(...ascii("GIF88a")))).toBeNull();
    expect(detectImageExt(bytes(...ascii("RIFF"), 1, 2, 3, 4, ...ascii("WAVEfmt ")))).toBeNull();
    expect(detectImageExt(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'></svg>"))).toBeNull();
    expect(detectImageExt(new TextEncoder().encode("<html><script>alert(1)</script>"))).toBeNull();
  });
});

describe("parseBoardImageFileName", () => {
  it("uuid.확장자만 통과한다", () => {
    expect(parseBoardImageFileName(`${ID}.jpg`)).toEqual({ id: ID, ext: "jpg" });
    expect(parseBoardImageFileName(`${ID}.webp`)).toEqual({ id: ID, ext: "webp" });
  });

  it("경로 조작·대문자·다른 확장자·덧붙은 글자는 null", () => {
    for (const name of [
      `${ID}.svg`,
      `${ID}.jpeg`,
      `${ID.toUpperCase()}.jpg`,
      `../${ID}.jpg`,
      `${ID}.jpg/x`,
      `${ID}.jpg.php`,
      `x${ID}.jpg`,
      "abc.jpg",
      "",
      `${ID.replaceAll("-", "")}.jpg`,
    ]) {
      expect(parseBoardImageFileName(name), name).toBeNull();
    }
  });
});

describe("parseImageLine", () => {
  it("우리 이미지 주소가 한 줄 전체일 때만 알아본다", () => {
    expect(parseImageLine(`![사진 설명](/api/board/images/${ID}.png)`)).toEqual({
      alt: "사진 설명",
      src: `/api/board/images/${ID}.png`,
    });
    expect(parseImageLine(`  ![](${boardImageUrl(ID, "gif")})  `)).toEqual({ alt: "", src: `/api/board/images/${ID}.gif` });
  });

  it("다른 주소·글자가 섞인 줄·목록 안은 null", () => {
    for (const line of [
      "![x](https://evil.example/a.png)",
      "![x](//evil.example/a.png)",
      `![x](https://promptfit.example/api/board/images/${ID}.png)`,
      `![x](/api/board/images/${ID}.svg)`,
      `앞글자 ![x](/api/board/images/${ID}.png)`,
      `![x](/api/board/images/${ID}.png) 뒷글자`,
      `- ![x](/api/board/images/${ID}.png)`,
      `[x](/api/board/images/${ID}.png)`,
    ]) {
      expect(parseImageLine(line), line).toBeNull();
    }
  });
});

describe("countBodyImages", () => {
  it("서로 다른 사진만 센다", () => {
    const body = `![a](/api/board/images/${ID}.png)\n![b](/api/board/images/${ID}.png)\n![c](/api/board/images/${ID2}.jpg)`;
    expect(countBodyImages(body)).toBe(2);
    expect(countBodyImages("사진 없음")).toBe(0);
  });
});

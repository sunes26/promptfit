// 미디어 수집용 가짜 클라이언트와 PNG 생성기. 네트워크 없이 --dry-run과 테스트에서 쓴다.
import { createHash } from "node:crypto";
import { deflateSync } from "node:zlib";
import { HttpError } from "../http";
import type { BinaryHttpClient } from "../media/types";
import type { HttpClient } from "../types";

const CRC_TABLE: readonly number[] = Array.from({ length: 256 }, (_, n) =>
  Array.from({ length: 8 }).reduce<number>((c) => (c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1), n),
);

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** 유효한 단색 RGB PNG(width x height). seed가 다르면 색(= 해시)이 달라진다. */
export function makePng(seed: number, width = 8, height = 8): Uint8Array {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 2, 0, 0, 0], 8); // 8bit, truecolor
  const pixel = [seed & 255, (seed >> 8) & 255, (seed * 7) & 255];
  const row = Buffer.from([0, ...Array.from({ length: width }).flatMap(() => pixel)]);
  const raw = Buffer.concat(Array.from({ length: height }, () => row));
  return new Uint8Array(
    Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk("IHDR", ihdr),
      chunk("IDAT", deflateSync(raw)),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}

const seedOf = (url: string): number => createHash("sha256").update(url).digest().readUInt32BE(0) & 0xffffff;

/** robots.txt는 404, 기사 페이지는 상대 경로 og:image가 있는 HTML을 돌려준다. */
export function createMediaFixtureHttp(): HttpClient {
  return {
    async getText(url) {
      const u = new URL(url);
      if (u.pathname === "/robots.txt") throw new HttpError("HTTP 404", 404, url);
      return `<html><head><meta property="og:image" content="/dry-run/${seedOf(url).toString(16)}.png"></head><body></body></html>`;
    },
    async getJson() {
      throw new Error("미디어 수집은 JSON을 쓰지 않습니다");
    },
  };
}

/** 어떤 URL이든 URL에서 만든 작은 유효 PNG를 돌려준다. */
export function createMediaFixtureBinary(): BinaryHttpClient {
  return {
    async getBinary(url) {
      return { bytes: makePng(seedOf(url)), contentType: "image/png" };
    },
  };
}

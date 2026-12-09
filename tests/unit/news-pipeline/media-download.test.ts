// @vitest-environment node
import { mkdtemp, readdir, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBinaryClient } from "../../../scripts/news-pipeline/media/binary-http";
import { downloadImage, isPublicHost } from "../../../scripts/news-pipeline/media/download";
import { detectImageKind } from "../../../scripts/news-pipeline/media/image-info";
import { makePng } from "../../../scripts/news-pipeline/fixtures/media-fixtures";
import type { BinaryHttpClient } from "../../../scripts/news-pipeline/media/types";

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "media-dl-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const client = (bytes: Uint8Array, contentType: string | null = "image/png"): BinaryHttpClient => ({
  getBinary: async () => ({ bytes, contentType }),
});
const URL_OK = "https://example.com/a.png";

describe("isPublicHost", () => {
  it.each(["localhost", "foo.localhost", "127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "0.0.0.0", "[::1]", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:7f00:1", "intranet", "2130706433", "printer.local"])(
    "%s 는 거부",
    (h) => expect(isPublicHost(h)).toBe(false),
  );
  it.each(["example.com", "i.ytimg.com", "8.8.8.8", "172.32.0.1", "2606:4700:4700::1111"])("%s 는 허용", (h) =>
    expect(isPublicHost(h)).toBe(true),
  );
});

describe("downloadImage", () => {
  it("PNG를 해시 파일명으로 저장하고 크기를 읽는다", async () => {
    const png = makePng(1, 8, 4);
    const res = await downloadImage(URL_OK, client(png), dir);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.image.localPath).toMatch(/^[0-9a-f]{16}\.png$/);
    expect(res.image).toMatchObject({ contentType: "image/png", width: 8, height: 4, bytes: png.length, deduped: false });
    expect(new Uint8Array(await readFile(path.join(dir, res.image.localPath)))).toEqual(png);
  });

  it("같은 내용은 다시 저장하지 않는다", async () => {
    const png = makePng(2);
    await downloadImage(URL_OK, client(png), dir);
    const again = await downloadImage("https://other.com/b.png", client(png), dir);
    expect(again.ok && again.image.deduped).toBe(true);
    expect(await readdir(dir)).toHaveLength(1);
  });

  it("Content-Type이 image/png여도 HTML 본문이면 거부한다", async () => {
    const html = new TextEncoder().encode("<html><script>alert(1)</script></html>");
    const res = await downloadImage(URL_OK, client(html, "image/png"), dir);
    expect(res).toMatchObject({ ok: false });
    expect(await readdir(dir)).toHaveLength(0);
  });

  it("SVG·비이미지 Content-Type·빈 응답·크기 초과를 거부한다", async () => {
    const svg = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>");
    expect((await downloadImage(URL_OK, client(svg, "image/svg+xml"), dir)).ok).toBe(false);
    expect((await downloadImage(URL_OK, client(makePng(3), "text/html"), dir)).ok).toBe(false);
    expect((await downloadImage(URL_OK, client(new Uint8Array()), dir)).ok).toBe(false);
    expect((await downloadImage(URL_OK, client(makePng(4)), dir, 10)).ok).toBe(false);
  });

  it("비공개 호스트는 요청하지 않는다", async () => {
    const getBinary = vi.fn();
    const res = await downloadImage("http://127.0.0.1/a.png", { getBinary }, dir);
    expect(res.ok).toBe(false);
    expect(getBinary).not.toHaveBeenCalled();
  });

  it("다운로드 오류는 사유와 함께 실패로 돌려준다", async () => {
    const res = await downloadImage(URL_OK, { getBinary: async () => Promise.reject(new Error("끊김")) }, dir);
    expect(res).toMatchObject({ ok: false });
  });

  it("매직 바이트로 형식을 판별한다", () => {
    expect(detectImageKind(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.ext).toBe("jpg");
    expect(detectImageKind(new TextEncoder().encode("GIF89a......"))?.ext).toBe("gif");
    expect(detectImageKind(new TextEncoder().encode("hello world!"))).toBeNull();
  });
});

describe("createBinaryClient", () => {
  const png = makePng(5);
  const opts = { sleep: async () => undefined, minIntervalMs: 0 };
  const respond = (body: Uint8Array | string, init: ResponseInit = {}) => new Response(body as BodyInit, { status: 200, ...init });

  it("본문과 content-type을 돌려준다", async () => {
    const c = createBinaryClient({ ...opts, fetch: (async () => respond(png, { headers: { "content-type": "image/png" } })) as typeof fetch });
    const r = await c.getBinary(URL_OK);
    expect(r.contentType).toBe("image/png");
    expect(r.bytes).toEqual(png);
  });

  it("Content-Length와 스트리밍 누적 둘 다로 크기 상한을 검사한다", async () => {
    const big = new Uint8Array(100);
    const byHeader = createBinaryClient({ ...opts, maxBytes: 50, retries: 0, fetch: (async () => respond(big, { headers: { "content-length": "100" } })) as typeof fetch });
    await expect(byHeader.getBinary(URL_OK)).rejects.toThrow(/너무 큽니다/);
    const stream = new ReadableStream<Uint8Array>({
      start(ctrl) {
        ctrl.enqueue(new Uint8Array(40));
        ctrl.enqueue(new Uint8Array(40));
        ctrl.close();
      },
    });
    const byStream = createBinaryClient({ ...opts, maxBytes: 50, retries: 0, fetch: (async () => new Response(stream, { status: 200 })) as typeof fetch });
    await expect(byStream.getBinary(URL_OK)).rejects.toThrow(/너무 큽니다/);
  });

  it("리다이렉트를 최대 3회 따라가고 사설 주소로의 이동은 막는다", async () => {
    const hops = vi.fn(async (url: string) => {
      if (url === "https://example.com/a.png") return new Response(null, { status: 302, headers: { location: "/b.png" } });
      return respond(png);
    });
    const ok = createBinaryClient({ ...opts, fetch: hops as unknown as typeof fetch });
    expect((await ok.getBinary(URL_OK)).bytes).toEqual(png);

    const loop = createBinaryClient({ ...opts, fetch: (async () => new Response(null, { status: 302, headers: { location: "/x" } })) as typeof fetch });
    await expect(loop.getBinary(URL_OK)).rejects.toThrow(/리다이렉트/);

    const ssrf = vi.fn(async () => new Response(null, { status: 302, headers: { location: "http://169.254.169.254/latest" } }));
    const evil = createBinaryClient({ ...opts, fetch: ssrf as unknown as typeof fetch });
    await expect(evil.getBinary(URL_OK)).rejects.toThrow(/허용되지 않는 주소/);
    expect(ssrf).toHaveBeenCalledTimes(1);
  });

  it("5xx는 재시도하고 404는 즉시 실패한다", async () => {
    let n = 0;
    const flaky = createBinaryClient({ ...opts, fetch: (async () => (++n < 2 ? new Response("x", { status: 503 }) : respond(png))) as typeof fetch });
    expect((await flaky.getBinary(URL_OK)).bytes).toEqual(png);
    expect(n).toBe(2);
    const calls = vi.fn(async () => new Response("x", { status: 404 }));
    const gone = createBinaryClient({ ...opts, fetch: calls as unknown as typeof fetch });
    await expect(gone.getBinary(URL_OK)).rejects.toThrow(/404/);
    expect(calls).toHaveBeenCalledTimes(1);
  });
});

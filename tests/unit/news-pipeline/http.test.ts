// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createHttpClient, HttpError } from "../../../scripts/news-pipeline/http";

const ok = (body: string) => new Response(body, { status: 200 });
const status = (s: number, headers: Record<string, string> = {}) => new Response("x", { status: s, headers });

function setup(responses: Array<Response | Error>, extra = {}) {
  const queue = [...responses];
  const fetchFn = vi.fn(async () => {
    const next = queue.shift();
    if (!next) throw new Error("응답 소진");
    if (next instanceof Error) throw next;
    return next;
  });
  const sleeps: number[] = [];
  const client = createHttpClient({
    fetch: fetchFn as unknown as typeof fetch,
    sleep: async (ms) => void sleeps.push(ms),
    minIntervalMs: 0,
    ...extra,
  });
  return { client, fetchFn, sleeps };
}

describe("createHttpClient", () => {
  it("성공하면 본문과 User-Agent 를 쓴다", async () => {
    const { client, fetchFn } = setup([ok("hello")]);
    expect(await client.getText("https://e.com/a")).toBe("hello");
    const init = (fetchFn.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect((init.headers as Record<string, string>)["user-agent"]).toBe("promptfit-news-collector/0.1");
  });
  it("getJson 은 JSON 을 해석하고, 깨진 JSON 은 HttpError", async () => {
    expect(await setup([ok('{"a":1}')]).client.getJson("https://e.com")).toEqual({ a: 1 });
    await expect(setup([ok("{")]).client.getJson("https://e.com")).rejects.toBeInstanceOf(HttpError);
  });
  it("5xx 는 지수 백오프로 재시도한다", async () => {
    const { client, fetchFn, sleeps } = setup([status(503), status(500), ok("fine")], { baseDelayMs: 100 });
    expect(await client.getText("https://e.com")).toBe("fine");
    expect(fetchFn).toHaveBeenCalledTimes(3);
    expect(sleeps).toEqual([100, 200]);
  });
  it("네트워크 오류도 재시도하고, 횟수를 넘기면 실패한다", async () => {
    const { client, fetchFn } = setup([new Error("boom"), new Error("boom"), new Error("boom")], { retries: 2 });
    await expect(client.getText("https://e.com")).rejects.toThrow(/boom/);
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });
  it("429 는 Retry-After 를 존중한다", async () => {
    const { client, sleeps } = setup([status(429, { "retry-after": "2" }), ok("ok")]);
    await client.getText("https://e.com");
    expect(sleeps).toEqual([2000]);
  });
  it("4xx(429 제외)는 즉시 실패하고 status 를 담는다", async () => {
    const { client, fetchFn } = setup([status(404), ok("never")]);
    const err = await client.getText("https://e.com").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(HttpError);
    expect((err as HttpError).status).toBe(404);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
  it("타임아웃이면 요청을 중단하고 실패한다", async () => {
    const hang = vi.fn((_u: string, init: RequestInit) =>
      new Promise<Response>((_, reject) => {
        init.signal?.addEventListener("abort", () => reject(new Error("aborted")));
      }),
    );
    const client = createHttpClient({
      fetch: hang as unknown as typeof fetch,
      sleep: async () => undefined,
      timeoutMs: 20,
      retries: 1,
      minIntervalMs: 0,
    });
    await expect(client.getText("https://e.com")).rejects.toThrow(/타임아웃/);
    expect(hang).toHaveBeenCalledTimes(2);
  });
  it("응답 크기 상한을 넘으면 재시도 없이 실패한다", async () => {
    const { client, fetchFn } = setup([ok("x".repeat(100))], { maxBytes: 10 });
    await expect(client.getText("https://e.com")).rejects.toThrow(/너무 큽니다/);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
  it("같은 호스트 요청 사이에 최소 간격을 둔다", async () => {
    let t = 1000;
    const { client, sleeps } = setup([ok("a"), ok("b")], { minIntervalMs: 300, now: () => t });
    await client.getText("https://e.com/1");
    await client.getText("https://e.com/2");
    expect(sleeps).toEqual([300]);
    t += 1000;
  });
  it("http(s) 가 아닌 URL 은 거부한다", async () => {
    await expect(setup([]).client.getText("file:///etc/passwd")).rejects.toBeInstanceOf(HttpError);
  });
});

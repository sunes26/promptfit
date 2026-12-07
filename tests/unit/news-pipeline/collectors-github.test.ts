// @vitest-environment node
import { describe, expect, it } from "vitest";
import { candidateSchema } from "../../../scripts/news-pipeline/types";
import { createGithubCollector } from "../../../scripts/news-pipeline/collectors/github";
import { detectLanguage } from "../../../scripts/news-pipeline/collectors/lang";
import { PERIOD_W49, fakeHttp, fixture, makeDeps } from "../../../scripts/news-pipeline/fixtures/test-helpers";

const body = JSON.parse(fixture("github-search.json")) as unknown;

describe("detectLanguage", () => {
  it("한글 비율로 판별한다", () => {
    expect(detectLanguage("한국어로 쓴 저장소 설명입니다")).toBe("ko");
    expect(detectLanguage("An English description")).toBe("und");
    expect(detectLanguage("")).toBe("und");
    expect(detectLanguage("MCP server for 노션", "en")).toBe("en");
  });
});

describe("githubCollector", () => {
  it("픽스처에서 후보를 만든다(stars, html_url, owner)", async () => {
    const r = await createGithubCollector({ topics: ["mcp"] }).collect(PERIOD_W49, makeDeps(fakeHttp(() => body)));
    expect(r.candidates).toHaveLength(3);
    expect(r.candidates[0]).toMatchObject({
      source: "github", kind: "code", tier: 3, language: "und",
      url: "https://github.com/wrong-nebula/forma", title: "wrong-nebula/forma", author: "wrong-nebula",
      metrics: { stars: 12098 },
    });
    r.candidates.forEach((c) => expect(candidateSchema.safeParse(c).success).toBe(true));
  });

  it("토큰이 있으면 Authorization 헤더를 보내고 없으면 보내지 않는다", async () => {
    const withToken = fakeHttp(() => body);
    await createGithubCollector({ topics: ["mcp"] }).collect(PERIOD_W49, makeDeps(withToken, { GITHUB_TOKEN: "ghp_secret123" }));
    expect(withToken.requests[0].opts?.headers).toMatchObject({
      Authorization: "Bearer ghp_secret123",
      Accept: "application/vnd.github+json",
    });
    expect(withToken.requests[0].opts?.headers?.["X-GitHub-Api-Version"]).toBeTruthy();

    const noToken = fakeHttp(() => body);
    const deps = makeDeps(noToken);
    await createGithubCollector({ topics: ["mcp"] }).collect(PERIOD_W49, deps);
    expect(noToken.requests[0].opts?.headers).not.toHaveProperty("Authorization");
    expect(deps.logs.some((l) => l.includes("GITHUB_TOKEN"))).toBe(true);
  });

  it("쿼리에 주제·KST 기간·최소 별이 들어가고 repo id로 중복 제거", async () => {
    const http = fakeHttp(() => body);
    const r = await createGithubCollector({ topics: ["llm", "mcp"], minStars: 80 }).collect(PERIOD_W49, makeDeps(http));
    expect(http.requests).toHaveLength(2);
    const q = new URL(http.requests[0].url).searchParams;
    expect(q.get("q")).toBe("topic:llm created:2026-11-28..2026-12-04 stars:>=80");
    expect(q.get("sort")).toBe("stars");
    expect(q.get("per_page")).toBe("30");
    expect(r.candidates).toHaveLength(3);
  });

  it("설명이 한글이면 language가 ko", async () => {
    const ko = { items: [{ id: 1, full_name: "a/b", html_url: "https://github.com/a/b", description: "에이전트를 위한 도구 모음", stargazers_count: 100, created_at: "2026-12-01T00:00:00Z", owner: { login: "a" } }] };
    const r = await createGithubCollector({ topics: ["llm"] }).collect(PERIOD_W49, makeDeps(fakeHttp(() => ko)));
    expect(r.candidates[0].language).toBe("ko");
  });

  it("rate limit(403/429)은 warnings로 남기고 토큰을 노출하지 않는다", async () => {
    const http = fakeHttp(() => {
      throw new Error("HTTP 403 rate limit exceeded token=ghp_secret123");
    });
    const r = await createGithubCollector({ topics: ["llm", "mcp"] }).collect(PERIOD_W49, makeDeps(http, { GITHUB_TOKEN: "ghp_secret123" }));
    expect(r.candidates).toEqual([]);
    expect(r.warnings).toHaveLength(2);
    expect(r.warnings.join("\n")).toContain("rate limit");
    expect(r.warnings.join("\n")).not.toContain("ghp_secret123");
  });

  it("스키마 위반 항목은 건너뛴다", async () => {
    const mixed = { items: [{ id: "x" }, ...(body as { items: unknown[] }).items.slice(0, 1)] };
    const r = await createGithubCollector({ topics: ["mcp"] }).collect(PERIOD_W49, makeDeps(fakeHttp(() => mixed)));
    expect(r.candidates).toHaveLength(1);
    expect(r.warnings.some((w) => w.includes("[0]"))).toBe(true);
  });
});

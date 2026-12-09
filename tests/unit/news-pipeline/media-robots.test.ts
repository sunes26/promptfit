// @vitest-environment node
import { describe, expect, it } from "vitest";
import { HttpError } from "../../../scripts/news-pipeline/http";
import { createRobotsChecker, isPathAllowed, parseRobots } from "../../../scripts/news-pipeline/media/robots";
import { fakeHttp } from "../../../scripts/news-pipeline/fixtures/test-helpers";

const TXT = `
User-agent: Googlebot
Disallow: /

User-agent: *
Disallow: /private/
Allow: /private/public/
Disallow: /*.pdf$
`;

describe("robots 파서", () => {
  const rules = parseRobots(TXT);
  it("* 그룹만 적용하고 가장 긴 매치가 이긴다", () => {
    expect(isPathAllowed(rules, "/blog/a")).toBe(true);
    expect(isPathAllowed(rules, "/private/x")).toBe(false);
    expect(isPathAllowed(rules, "/private/public/x")).toBe(true);
    expect(isPathAllowed(rules, "/doc/a.pdf")).toBe(false);
    expect(isPathAllowed(rules, "/doc/a.pdf?x=1")).toBe(true);
  });
  it("전용 그룹이 있으면 * 대신 그것을 쓴다", () => {
    const own = parseRobots("User-agent: *\nDisallow: /\n\nUser-agent: promptfit-news-collector\nAllow: /\n");
    expect(isPathAllowed(own, "/anything")).toBe(true);
  });
  it("빈 Disallow는 전체 허용", () => {
    expect(isPathAllowed(parseRobots("User-agent: *\nDisallow:\n"), "/x")).toBe(true);
  });
});

describe("createRobotsChecker", () => {
  it("규칙에 따라 허용·불허하고 호스트별로 한 번만 받는다", async () => {
    const http = fakeHttp(() => TXT);
    const checker = createRobotsChecker(http);
    expect((await checker.check("https://a.com/ok")).allowed).toBe(true);
    const denied = await checker.check("https://a.com/private/x");
    expect(denied.allowed).toBe(false);
    expect(denied.reason).toContain("robots");
    expect(http.requests.map((r) => r.url)).toEqual(["https://a.com/robots.txt"]);
  });

  it("404는 허용한다", async () => {
    const checker = createRobotsChecker(
      fakeHttp((url) => {
        throw new HttpError("HTTP 404", 404, url);
      }),
    );
    expect((await checker.check("https://a.com/x")).allowed).toBe(true);
  });

  it.each([500, 503, 0, 403, 429])("취득 실패(status %i)는 보수적으로 불허한다", async (status) => {
    const checker = createRobotsChecker(
      fakeHttp((url) => {
        throw new HttpError("실패", status, url);
      }),
    );
    const r = await checker.check("https://a.com/x");
    expect(r.allowed).toBe(false);
    expect(r.reason).toContain("보수적");
  });

  it("http(s)가 아닌 URL은 불허", async () => {
    const checker = createRobotsChecker(fakeHttp(() => ""));
    expect((await checker.check("ftp://a.com/x")).allowed).toBe(false);
  });
});

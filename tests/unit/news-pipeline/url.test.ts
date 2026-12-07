// @vitest-environment node
import { describe, expect, it } from "vitest";
import { normalizeUrl, urlHash } from "../../../scripts/news-pipeline/url";

describe("normalizeUrl", () => {
  it("추적 파라미터를 제거한다", () => {
    expect(
      normalizeUrl("https://example.com/a?utm_source=x&UTM_medium=y&fbclid=1&gclid=2&ref=h&ref_src=t&mc_cid=3&igshid=4&source=rss&id=7"),
    ).toBe("https://example.com/a?id=7");
  });
  it("호스트 소문자·www 제거·fragment 제거·트레일링 슬래시 정리", () => {
    expect(normalizeUrl("https://WWW.Example.COM/Path/#top")).toBe("https://example.com/Path");
    expect(normalizeUrl("https://example.com/")).toBe("https://example.com");
    expect(normalizeUrl("https://example.com/a///")).toBe("https://example.com/a");
  });
  it("쿼리 키를 정렬한다", () => {
    expect(normalizeUrl("https://e.com/?b=2&a=1")).toBe(normalizeUrl("https://e.com/?a=1&b=2"));
  });
  it("http 를 https 로 바꾸지 않는다", () => {
    expect(normalizeUrl("http://example.com/x")).toBe("http://example.com/x");
  });
  it("잘못된 URL·비 http 프로토콜은 null", () => {
    expect(normalizeUrl("not a url")).toBeNull();
    expect(normalizeUrl("ftp://example.com/x")).toBeNull();
    expect(normalizeUrl("javascript:alert(1)")).toBeNull();
  });
});

describe("urlHash", () => {
  it("16자 hex 이고 결정적이다", () => {
    const h = urlHash("https://example.com/a");
    expect(h).toMatch(/^[0-9a-f]{16}$/);
    expect(urlHash("https://example.com/a")).toBe(h);
    expect(urlHash("https://example.com/b")).not.toBe(h);
  });
});

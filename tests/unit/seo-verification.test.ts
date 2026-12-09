import { describe, expect, it } from "vitest";
import { siteVerification } from "@/lib/seo/verification";

describe("siteVerification", () => {
  it("값이 없으면 아무것도 내지 않는다", () => {
    expect(siteVerification({})).toBeUndefined();
    expect(siteVerification({ NEXT_PUBLIC_NAVER_SITE_VERIFICATION: "  ", NEXT_PUBLIC_BING_SITE_VERIFICATION: "" })).toBeUndefined();
  });

  it("네이버 값은 naver-site-verification 메타로 나간다", () => {
    expect(siteVerification({ NEXT_PUBLIC_NAVER_SITE_VERIFICATION: " abc123 " })).toEqual({
      other: { "naver-site-verification": "abc123" },
    });
  });

  it("빙 값은 msvalidate.01 메타로 나간다", () => {
    expect(siteVerification({ NEXT_PUBLIC_BING_SITE_VERIFICATION: "XYZ" })).toEqual({
      other: { "msvalidate.01": "XYZ" },
    });
  });

  it("둘 다 있으면 둘 다 낸다", () => {
    expect(
      siteVerification({ NEXT_PUBLIC_NAVER_SITE_VERIFICATION: "n", NEXT_PUBLIC_BING_SITE_VERIFICATION: "b" }),
    ).toEqual({ other: { "naver-site-verification": "n", "msvalidate.01": "b" } });
  });
});

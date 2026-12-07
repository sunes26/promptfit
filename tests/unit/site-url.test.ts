import { describe, expect, it } from "vitest";
import { resolveSiteUrl } from "@/lib/site";

describe("resolveSiteUrl", () => {
  it("NEXT_PUBLIC_SITE_URL이 있으면 그 값을 쓴다", () => {
    expect(
      resolveSiteUrl({
        NEXT_PUBLIC_SITE_URL: "https://promptfit.kr",
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "prod.vercel.app",
        VERCEL_URL: "x.vercel.app",
      }),
    ).toBe("https://promptfit.kr");
  });

  it("끝의 슬래시는 걷어 낸다", () => {
    expect(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://promptfit.kr/" })).toBe("https://promptfit.kr");
    expect(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://promptfit.kr///" })).toBe("https://promptfit.kr");
  });

  it("빈 문자열은 없는 값으로 본다", () => {
    expect(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "  ", VERCEL_URL: "x.vercel.app" })).toBe("https://x.vercel.app");
  });

  it("운영 배포에서는 운영 도메인을 쓴다", () => {
    expect(
      resolveSiteUrl({
        VERCEL_ENV: "production",
        VERCEL_PROJECT_PRODUCTION_URL: "promptfit.vercel.app",
        VERCEL_URL: "promptfit-abc.vercel.app",
      }),
    ).toBe("https://promptfit.vercel.app");
  });

  it("운영이 아니면 배포 주소(VERCEL_URL)를 쓴다", () => {
    expect(
      resolveSiteUrl({
        VERCEL_ENV: "preview",
        VERCEL_PROJECT_PRODUCTION_URL: "promptfit.vercel.app",
        VERCEL_URL: "promptfit-abc.vercel.app",
      }),
    ).toBe("https://promptfit-abc.vercel.app");
  });

  it("운영인데 운영 도메인이 비어 있으면 VERCEL_URL로 내려간다", () => {
    expect(resolveSiteUrl({ VERCEL_ENV: "production", VERCEL_URL: "promptfit-abc.vercel.app" })).toBe(
      "https://promptfit-abc.vercel.app",
    );
  });

  it("아무것도 없으면 로컬 주소다", () => {
    expect(resolveSiteUrl({})).toBe("http://localhost:3000");
  });

  it("입력 객체를 바꾸지 않는다", () => {
    const env = Object.freeze({ VERCEL_URL: "x.vercel.app/" });
    expect(resolveSiteUrl(env)).toBe("https://x.vercel.app");
  });
});

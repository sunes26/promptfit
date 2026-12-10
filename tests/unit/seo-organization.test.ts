import { describe, expect, it } from "vitest";
import { ORGANIZATION_ID, ORGANIZATION_SAME_AS, articleJsonLd, courseJsonLd, organizationJsonLd, websiteJsonLd } from "@/lib/seo/jsonld";
import { softwareSourceCodeJsonLd } from "@/lib/catalog/jsonld";
import { getSkillItem } from "@/lib/catalog";
import { SITE } from "@/lib/site";

type Rec = Record<string, Record<string, unknown>>;

describe("Organization JSON-LD @id", () => {
  it("@id는 사이트 주소 기준의 고정 값", () => {
    expect(ORGANIZATION_ID).toBe(`${SITE.url}/#organization`);
  });

  it("organizationJsonLd가 @id와 이름·로고를 가진다", () => {
    expect(organizationJsonLd()).toMatchObject({
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      name: SITE.name,
      alternateName: SITE.nameEn,
      url: SITE.url,
      logo: { "@type": "ImageObject" },
    });
  });

  it("공식 채널을 증명할 수 없으면 sameAs를 내지 않는다", () => {
    expect(organizationJsonLd()).not.toHaveProperty("sameAs");
  });

  it("확인된 공식 채널 배열이 비어 있다(채널이 생기면 한 줄 추가)", () => {
    expect(ORGANIZATION_SAME_AS).toEqual([]);
  });

  it("채널 주소를 넘기면 sameAs로 그대로 싣는다", () => {
    const url = "https://www.youtube.com/@example";
    expect(organizationJsonLd([url])).toMatchObject({ sameAs: [url] });
  });

  it("WebSite·Article·Course가 같은 @id로 발행자를 가리킨다", () => {
    const article = articleJsonLd({ title: "t", description: "d", path: "/x", dateModified: "2026-12-01" }) as Rec;
    const course = courseJsonLd({ title: "t", description: "d", path: "/c", level: "초급", coreMinutes: 0, outcomes: [] }) as Rec;
    const website = websiteJsonLd() as Rec;
    expect(website.publisher["@id"]).toBe(ORGANIZATION_ID);
    expect(article.publisher["@id"]).toBe(ORGANIZATION_ID);
    expect(article.author["@id"]).toBe(ORGANIZATION_ID);
    expect(course.provider["@id"]).toBe(ORGANIZATION_ID);
  });

  it("카탈로그 SoftwareSourceCode의 발행자도 같은 @id", () => {
    const item = getSkillItem("humanizer")!;
    const data = softwareSourceCodeJsonLd(item, "/skills/humanizer") as Rec;
    expect(data.publisher["@id"]).toBe(ORGANIZATION_ID);
  });
});

import { describe, expect, it } from "vitest";
import { metadata } from "@/app/about/page";
import sitemap from "@/app/sitemap";
import { ABOUT_DESCRIPTION, ABOUT_FAQ, ABOUT_MORE_LINKS, ABOUT_OFFERS, ABOUT_TITLE } from "@/lib/about";
import { ORGANIZATION_ID, aboutPageJsonLd, absoluteUrl, faqPageJsonLd } from "@/lib/seo/jsonld";
import { existsSync } from "node:fs";
import path from "node:path";

describe("/about 색인·메타데이터", () => {
  it("사이트맵에 /about이 있다", () => {
    expect(sitemap().map((e) => e.url)).toContain(absoluteUrl("/about"));
  });

  it("canonical과 OG가 /about을 가리킨다", () => {
    expect(metadata.alternates?.canonical).toBe("/about");
    expect(metadata.openGraph?.url).toBe("/about");
    expect(metadata.title).toBe(ABOUT_TITLE);
  });
});

describe("/about JSON-LD", () => {
  it("AboutPage는 운영 주체를 Organization @id로만 가리킨다(정의를 다시 만들지 않는다)", () => {
    const ld = aboutPageJsonLd({ title: ABOUT_TITLE, description: ABOUT_DESCRIPTION, path: "/about" }) as Record<
      string,
      unknown
    >;
    expect(ld["@type"]).toBe("AboutPage");
    expect(ld.url).toBe(absoluteUrl("/about"));
    expect(ld.mainEntity).toEqual({ "@id": ORGANIZATION_ID });
    expect(ld.about).toEqual({ "@id": ORGANIZATION_ID });
  });

  it("FAQPage는 화면의 질문·답과 같은 문구를 쓴다", () => {
    const ld = faqPageJsonLd(ABOUT_FAQ) as { "@type": string; mainEntity: { name: string; acceptedAnswer: { text: string } }[] };
    expect(ld["@type"]).toBe("FAQPage");
    expect(ld.mainEntity.map((q) => q.name)).toEqual(ABOUT_FAQ.map((f) => f.question));
    expect(ld.mainEntity.map((q) => q.acceptedAnswer.text)).toEqual(ABOUT_FAQ.map((f) => f.answer));
  });
});

describe("/about 링크", () => {
  it("거는 링크는 모두 실제로 있는 경로다", () => {
    const hrefs = [...ABOUT_OFFERS.map((o) => o.link.href), ...ABOUT_MORE_LINKS.map((l) => l.href)];
    for (const href of hrefs) {
      const dir = path.join(process.cwd(), "src/app", href);
      expect(existsSync(path.join(dir, "page.tsx")), href).toBe(true);
    }
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Footer } from "@/components/layout/Footer";
import { SITE } from "@/lib/site";

// 영문 표기는 "Promptfit"이 기준이다(SITE.nameEn). 근거: 코드·README·llms.txt·JSON-LD alternateName이 모두 이 표기.
describe("영문 브랜드 표기", () => {
  it("SITE.nameEn은 Promptfit", () => {
    expect(SITE.nameEn).toBe("Promptfit");
  });

  it("푸터 저작권 표기가 SITE.nameEn과 같다", () => {
    const html = renderToStaticMarkup(Footer());
    expect(html).toContain(`© 2026 ${SITE.nameEn}. All rights reserved.`);
    expect(html).not.toContain("PromptFit");
  });
});

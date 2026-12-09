// @vitest-environment node
import { describe, expect, it } from "vitest";
import { checkComposition, type CompositionItem } from "../../../scripts/news-pipeline/compose";

const item = (over: Partial<CompositionItem> = {}): CompositionItem => ({
  category: "product",
  isNewTech: false,
  company: null,
  korea: false,
  manual: false,
  promoType: "none",
  ...over,
});

/** 모든 기준을 만족하는 10건 */
function good(): CompositionItem[] {
  return [
    item({ category: "new-tech", isNewTech: true, company: "OpenAI", manual: true }),
    item({ category: "new-tech", isNewTech: true, company: "Google", manual: true }),
    item({ category: "new-tech", isNewTech: true, company: "Anthropic" }),
    item({ category: "product", company: "Microsoft", korea: true }),
    item({ category: "tool", company: "Meta" }),
    item({ category: "tip", company: "NVIDIA" }),
    item({ category: "industry", company: "Amazon" }),
    item({ category: "society" }),
    item({ category: "case", promoType: "customer-story", company: "Apple" }),
    item({ category: "product", company: "Perplexity" }),
  ];
}
const codes = (items: CompositionItem[]) => checkComposition(items).map((v) => v.code);

describe("checkComposition", () => {
  it("기준을 모두 만족하면 위반이 없다", () => {
    expect(checkComposition(good())).toEqual([]);
  });
  it("건수 10 미만", () => {
    expect(codes(good().slice(0, 9))).toContain("COUNT_MIN");
  });
  it("신기술 3건 미만, 제품·도구 2건 미만, 팁 없음, 사회·산업 없음", () => {
    const items = good().map((i) => ({ ...i, isNewTech: false, category: "case" }));
    expect(codes(items)).toEqual(expect.arrayContaining(["NEW_TECH_MIN", "PRODUCT_TOOL_MIN", "TIP_MIN", "SOCIETY_INDUSTRY_MIN"]));
  });
  it("한 회사 ⌊N×0.3⌋ 초과: N=10이면 4건부터 위반, 3건은 통과", () => {
    const base = good();
    const with3 = base.map((i, k) => (k < 3 ? { ...i, company: "OpenAI", category: ["new-tech", "tool", "tip"][k]! } : i));
    expect(codes(with3)).not.toContain("COMPANY_MAX");
    const with4 = base.map((i, k) => (k < 4 ? { ...i, company: "OpenAI" } : i));
    expect(codes(with4)).toContain("COMPANY_MAX");
  });
  it("같은 회사 소식끼리 카테고리가 같으면 위반", () => {
    const items = good();
    items[3] = { ...items[3]!, company: "OpenAI", category: "new-tech" };
    expect(codes(items)).toContain("COMPANY_SAME_CATEGORY");
  });
  it("서로 다른 회사 5곳 미만", () => {
    const items = good().map((i) => ({ ...i, company: i.company ? "OpenAI" : null }));
    expect(codes(items)).toContain("COMPANY_DIVERSITY");
  });
  it("한국 관련 없음, 수동 제출 2건 미만", () => {
    const items = good().map((i) => ({ ...i, korea: false, manual: false }));
    expect(codes(items)).toEqual(expect.arrayContaining(["KOREA_MIN", "MANUAL_MIN"]));
  });
  it("팁·사례·사회산업 상한과 기업 고객 사례 1건 제한", () => {
    const items = good();
    items[0] = { ...items[0]!, category: "tip" };
    items[1] = { ...items[1]!, category: "tip" };
    items[2] = { ...items[2]!, category: "tip" };
    expect(codes(items)).toContain("TIP_MAX");
    const cases = good().map((i, k) => (k >= 7 ? { ...i, category: "case", promoType: "customer-story" } : i));
    expect(codes(cases)).toEqual(expect.arrayContaining(["CASE_MAX", "CUSTOMER_STORY_MAX"]));
    const soc = good().map((i, k) => (k >= 5 ? { ...i, category: "society" } : i));
    expect(codes(soc)).toContain("SOCIETY_INDUSTRY_MAX");
  });
  it("모든 위반에 code와 message가 있고 입력을 바꾸지 않는다", () => {
    const items = Object.freeze(good().slice(0, 3).map((i) => Object.freeze(i)));
    for (const v of checkComposition(items)) {
      expect(v.code).toMatch(/^[A-Z_]+$/);
      expect(v.message.length).toBeGreaterThan(0);
    }
  });
});

// @vitest-environment node
import { describe, expect, it } from "vitest";
import { defaultRules, matchesAny, modelKeyOf, parseRules } from "../../../scripts/news-pipeline/rules";

describe("rules.json 로더", () => {
  const rules = defaultRules();
  it("패턴은 대소문자를 무시한다", () => {
    expect(matchesAny(rules.novelty.N1.patterns, "INTRODUCING Foo")).toBe(true);
  });
  it("제품명+버전 키를 뽑는다", () => {
    expect(modelKeyOf("Welcome Qwen 4: on-device", rules)).toBe("qwen 4");
    expect(modelKeyOf("Introducing GPT-5.1 today", rules)).toBe("gpt 5.1");
    expect(modelKeyOf("MedGemma 2 is here", rules)).toBe("medgemma 2");
    expect(modelKeyOf("Sierra completes 3 months of work", rules)).toBeNull();
    expect(modelKeyOf("Top 10 tips", rules)).toBeNull();
  });
  it("형식이 틀린 설정은 throw한다", () => {
    expect(() => parseRules({ version: 2 })).toThrow();
  });
});

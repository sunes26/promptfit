import { describe, expect, it } from "vitest";
import { findTemplateInputs, templateEntryToInput, type TemplateLike } from "./templates";

const vars = [{ key: "topic", label: "주제" }];

function entry(over: Partial<TemplateLike> = {}): TemplateLike {
  return { id: "prompt-aaa", slug: "summary", title: "요약 템플릿", template: "{{topic}}을 요약해 줘", variables: vars, ...over };
}

describe("templateEntryToInput", () => {
  it("{{key}}를 [라벨]로 바꾸고 출처 정보를 채운다", () => {
    expect(templateEntryToInput(entry())).toEqual({
      title: "요약 템플릿",
      body: "[주제]을 요약해 줘",
      originalBody: "[주제]을 요약해 줘",
      sourceType: "template",
      sourceRef: "prompt-aaa",
      sourceHref: "/prompts/summary",
      blankValues: {},
      memo: "",
    });
  });

  it("보관함 한도를 넘는 템플릿은 null", () => {
    expect(templateEntryToInput(entry({ template: "가".repeat(8001) }))).toBeNull();
  });
});

describe("findTemplateInputs", () => {
  const entries = [entry(), entry({ id: "prompt-bbb", slug: "other", title: "다른 것" })];

  it("없는 id와 중복 id는 건너뛰고 센다", () => {
    const r = findTemplateInputs(["prompt-aaa", "nope", "prompt-aaa", "prompt-bbb"], entries);
    expect(r.inputs.map((i) => i.sourceRef)).toEqual(["prompt-aaa", "prompt-bbb"]);
    expect(r.missing).toBe(2);
  });

  it("변환할 수 없는 템플릿도 missing으로 센다", () => {
    const r = findTemplateInputs(["prompt-aaa"], [entry({ template: "가".repeat(9000) })]);
    expect(r).toEqual({ inputs: [], missing: 1 });
  });
});

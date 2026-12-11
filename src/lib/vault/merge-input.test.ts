import { describe, expect, it } from "vitest";
import { toMergeInput } from "./merge-input";
import { createInputSchema } from "./schema";
import type { VaultItem } from "./types";

const item = (over: Partial<VaultItem> = {}): VaultItem => ({
  id: "00000000-0000-4000-8000-000000000001",
  title: "제목",
  body: "본문",
  originalBody: "본문",
  sourceType: "template",
  sourceRef: "p1",
  sourceHref: "/prompts/p1",
  blankValues: {},
  memo: "",
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  ...over,
});

describe("toMergeInput", () => {
  it("정상 항목은 그대로 두고 id·시각은 뺀다", () => {
    const out = toMergeInput(item());
    expect(out).toEqual({
      title: "제목",
      body: "본문",
      originalBody: "본문",
      sourceType: "template",
      sourceRef: "p1",
      sourceHref: "/prompts/p1",
      blankValues: {},
      memo: "",
    });
    expect(createInputSchema.safeParse(out).success).toBe(true);
  });

  it("제목이 공백이면 본문 첫 줄(120자)을, 그것도 없으면 '제목 없음'을 쓴다", () => {
    expect(toMergeInput(item({ title: "   ", body: "\n  첫 줄 내용\n둘째 줄" }))?.title).toBe("첫 줄 내용");
    expect(toMergeInput(item({ title: "", body: "가".repeat(300) }))?.title).toHaveLength(120);
    expect(toMergeInput(item({ title: " ", body: "x" }))?.title).toBe("x");
  });

  it("본문이 공백뿐이면 보내지 않는다", () => {
    expect(toMergeInput(item({ body: " \n\t " }))).toBeNull();
  });

  it("긴 빈칸 이름·값은 뺀다", () => {
    const out = toMergeInput(item({ blankValues: { ok: "값", [`k${"x".repeat(120)}`]: "v", big: "y".repeat(8001) } }));
    expect(out?.blankValues).toEqual({ ok: "값" });
    expect(createInputSchema.safeParse(out).success).toBe(true);
  });

  it("사이트 안 경로가 아닌 sourceHref는 null", () => {
    expect(toMergeInput(item({ sourceHref: "//evil.example" }))?.sourceHref).toBeNull();
    expect(toMergeInput(item({ sourceHref: "/a b" }))?.sourceHref).toBeNull();
  });

  it("출처 종류가 있는데 키가 없으면 직접 작성으로 본다", () => {
    const out = toMergeInput(item({ sourceType: "lesson", sourceRef: null }));
    expect(out).toMatchObject({ sourceType: "custom", sourceRef: null });
    expect(createInputSchema.safeParse(out).success).toBe(true);
  });

  it("직접 작성인데 키가 있으면 키를 지운다", () => {
    const out = toMergeInput(item({ sourceType: "custom", sourceRef: "zzz" }));
    expect(out).toMatchObject({ sourceType: "custom", sourceRef: null });
    expect(createInputSchema.safeParse(out).success).toBe(true);
  });

  it("공백뿐인 원문은 null", () => {
    expect(toMergeInput(item({ originalBody: "  " }))?.originalBody).toBeNull();
  });
});

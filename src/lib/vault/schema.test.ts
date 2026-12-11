import { describe, expect, it } from "vitest";
import { createInputSchema, idSchema, importInputSchema, updateInputSchema } from "./schema";

const base = {
  title: "회의록 정리",
  body: "[읽을 사람]용으로 정리해 줘.",
  originalBody: "[읽을 사람]용으로 정리해 줘.",
  sourceType: "template",
  sourceRef: "meeting-notes",
  sourceHref: "/prompts/meeting-notes",
  blankValues: { "읽을 사람": "김 팀장" },
};

describe("createInputSchema", () => {
  it("올바른 값을 통과시키고 제목 앞뒤 공백을 지운다", () => {
    const parsed = createInputSchema.parse({ ...base, title: "  회의록 정리 " });
    expect(parsed.title).toBe("회의록 정리");
    expect(parsed.memo).toBe("");
  });

  it("직접 작성은 출처 키가 없어야 하고, 나머지는 꼭 있어야 한다", () => {
    expect(createInputSchema.safeParse({ ...base, sourceType: "custom" }).success).toBe(false);
    expect(createInputSchema.safeParse({ ...base, sourceRef: null }).success).toBe(false);
    expect(
      createInputSchema.safeParse({ ...base, sourceType: "custom", sourceRef: null, sourceHref: null, originalBody: null })
        .success,
    ).toBe(true);
  });

  it("한도를 넘으면 거절한다(제목 120·본문 8000·메모 500)", () => {
    expect(createInputSchema.safeParse({ ...base, title: "가".repeat(121) }).success).toBe(false);
    expect(createInputSchema.safeParse({ ...base, body: "가".repeat(8001) }).success).toBe(false);
    expect(createInputSchema.safeParse({ ...base, memo: "가".repeat(501) }).success).toBe(false);
    expect(createInputSchema.safeParse({ ...base, title: "가".repeat(120), body: "가".repeat(8000) }).success).toBe(
      true,
    );
  });

  it("빈 제목·빈 본문은 거절한다", () => {
    expect(createInputSchema.safeParse({ ...base, title: "   " }).success).toBe(false);
    expect(createInputSchema.safeParse({ ...base, body: "" }).success).toBe(false);
  });

  it("원본 링크는 사이트 안 경로만 받는다", () => {
    for (const bad of ["javascript:alert(1)", "https://evil.example", "//evil.example", "/\\evil", "prompts/x", "/\t/evil.example", "/a b"]) {
      expect(createInputSchema.safeParse({ ...base, sourceHref: bad }).success, bad).toBe(false);
    }
    expect(createInputSchema.safeParse({ ...base, sourceHref: "/board/12" }).success).toBe(true);
  });

  it("빈칸 값은 문자열만, 너무 크면 거절한다", () => {
    expect(createInputSchema.safeParse({ ...base, blankValues: { a: 1 } }).success).toBe(false);
    expect(createInputSchema.safeParse({ ...base, blankValues: { a: "가".repeat(9000) } }).success).toBe(false);
  });

  it("모르는 출처 종류는 거절한다", () => {
    expect(createInputSchema.safeParse({ ...base, sourceType: "news" }).success).toBe(false);
  });
});

describe("updateInputSchema", () => {
  it("id와 고칠 값 하나 이상이 있어야 한다", () => {
    const id = "6f1c2b8e-1d2a-4c3b-9e8f-0a1b2c3d4e5f";
    expect(updateInputSchema.safeParse({ id }).success).toBe(false);
    expect(updateInputSchema.safeParse({ id, memo: "메모" }).success).toBe(true);
    expect(updateInputSchema.safeParse({ id: "x", memo: "메모" }).success).toBe(false);
  });

  it("출처·원본 값은 받지 않는다(지워진다)", () => {
    const id = "6f1c2b8e-1d2a-4c3b-9e8f-0a1b2c3d4e5f";
    const parsed = updateInputSchema.parse({ id, body: "새 본문", sourceType: "board", originalBody: "x" });
    expect(parsed).toEqual({ id, body: "새 본문" });
  });
});

describe("idSchema", () => {
  it("uuid만 받는다", () => {
    expect(idSchema.safeParse("6f1c2b8e-1d2a-4c3b-9e8f-0a1b2c3d4e5f").success).toBe(true);
    expect(idSchema.safeParse("1 or 1=1").success).toBe(false);
  });
});

describe("importInputSchema", () => {
  it("최대 20개 항목 배열만 받는다", () => {
    expect(importInputSchema.safeParse([base]).success).toBe(true);
    expect(importInputSchema.safeParse(Array.from({ length: 21 }, () => base)).success).toBe(false);
    expect(importInputSchema.safeParse("x").success).toBe(false);
  });
});

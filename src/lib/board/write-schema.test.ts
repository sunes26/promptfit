import { describe, expect, it } from "vitest";
import { firstErrorField, validateEdit, validateWrite, type WriteFormValues } from "./write-schema";

const VALID: WriteFormValues = {
  category: "question",
  title: "ChatGPT가 같은 말만 반복해요",
  body: "같은 답변이 계속 나와요. 어떻게 해야 하나요?",
};

describe("validateWrite", () => {
  it("올바른 값은 통과한다", () => {
    expect(validateWrite(VALID).ok).toBe(true);
  });

  it("분류가 비어 있으면 분류 에러", () => {
    const result = validateWrite({ ...VALID, category: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.category).toBe("분류를 선택해 주세요.");
  });

  it("공지 분류는 고를 수 없다", () => {
    expect(validateWrite({ ...VALID, category: "notice" }).ok).toBe(false);
  });

  it("제목은 trim 후 2자 이상 80자 이하", () => {
    expect(validateWrite({ ...VALID, title: " a " }).ok).toBe(false);
    expect(validateWrite({ ...VALID, title: " ab " }).ok).toBe(true);
    expect(validateWrite({ ...VALID, title: "가".repeat(80) }).ok).toBe(true);
    expect(validateWrite({ ...VALID, title: "가".repeat(81) }).ok).toBe(false);
  });

  it("본문은 trim 후 10자 이상 5000자 이하", () => {
    expect(validateWrite({ ...VALID, body: `   ${"가".repeat(9)}   ` }).ok).toBe(false);
    expect(validateWrite({ ...VALID, body: "가".repeat(10) }).ok).toBe(true);
    expect(validateWrite({ ...VALID, body: "가".repeat(5000) }).ok).toBe(true);
    expect(validateWrite({ ...VALID, body: "가".repeat(5001) }).ok).toBe(false);
  });

  it("통과한 데이터는 trim된 값이다", () => {
    const result = validateWrite({ ...VALID, title: "  제목입니다  " });
    expect(result.ok && result.data.title).toBe("제목입니다");
  });

  it("빈 폼은 분류·제목·본문 에러를 모두 돌려준다", () => {
    const result = validateWrite({ category: "", title: "", body: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(["body", "category", "title"]);
      expect(firstErrorField(result.errors)).toBe("category");
    }
  });
});

describe("validateEdit", () => {
  it("accepts a valid title and body and trims them", () => {
    const result = validateEdit({ title: "  고친 제목  ", body: "내용은 열 글자를 넘겨요 충분히" });
    expect(result).toEqual({ ok: true, data: { title: "고친 제목", body: "내용은 열 글자를 넘겨요 충분히" } });
  });

  it("reports the same title/body errors as writing, and never asks for a category", () => {
    const result = validateEdit({ title: "a", body: "짧음" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(["body", "title"]);
    }
  });
});

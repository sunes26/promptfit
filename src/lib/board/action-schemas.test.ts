import { describe, expect, it } from "vitest";
import { createCommentSchema, parseInput, reportSchema, targetIdSchema } from "./action-schemas";

describe("parseInput", () => {
  it("댓글 본문을 trim 한다", () => {
    const result = parseInput(createCommentSchema, { postId: 3, body: "  안녕  " });
    expect(result).toEqual({ ok: true, data: { postId: 3, body: "안녕" } });
  });

  it("빈 댓글과 2000자 초과를 거부한다", () => {
    expect(parseInput(createCommentSchema, { postId: 3, body: "   " })).toMatchObject({ ok: false, error: "invalid" });
    expect(parseInput(createCommentSchema, { postId: 3, body: "가".repeat(2000) }).ok).toBe(true);
    expect(parseInput(createCommentSchema, { postId: 3, body: "가".repeat(2001) }).ok).toBe(false);
  });

  it("id는 양의 정수만 받는다", () => {
    expect(parseInput(targetIdSchema, 5).ok).toBe(true);
    for (const bad of [0, -1, 1.5, "7", null, undefined, Number.NaN]) {
      expect(parseInput(targetIdSchema, bad).ok).toBe(false);
    }
  });

  it("신고 사유는 정해진 5가지, 상세는 300자까지", () => {
    const base = { targetType: "post", targetId: 1 };
    expect(parseInput(reportSchema, { ...base, reason: "spam" }).ok).toBe(true);
    expect(parseInput(reportSchema, { ...base, reason: "hack" })).toMatchObject({ ok: false, error: "invalid" });
    expect(parseInput(reportSchema, { ...base, reason: "other", detail: "가".repeat(300) }).ok).toBe(true);
    expect(parseInput(reportSchema, { ...base, reason: "other", detail: "가".repeat(301) }).ok).toBe(false);
    expect(parseInput(reportSchema, { targetType: "user", targetId: 1, reason: "spam" }).ok).toBe(false);
  });
});

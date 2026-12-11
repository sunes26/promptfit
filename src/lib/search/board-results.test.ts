import { describe, expect, it } from "vitest";
import { boardSnippet, parseBoardSearchResponse } from "./board-results";

describe("boardSnippet", () => {
  it("검색어가 처음 나오는 곳 앞뒤를 잘라 양쪽에 말줄임을 붙인다", () => {
    const text = `${"가".repeat(60)} 회의록 정리가 귀찮아서 만들었어요. ${"나".repeat(200)}`;
    const out = boardSnippet(text, "회의록");
    expect(out.startsWith("… ")).toBe(true);
    expect(out.endsWith(" …")).toBe(true);
    expect(out).toContain("회의록 정리가");
    expect(out.length).toBeLessThan(140);
  });

  it("앞이 짧으면 앞쪽 말줄임을 붙이지 않는다", () => {
    const out = boardSnippet("회의록 요약이 길어요", "회의록");
    expect(out).toBe("회의록 요약이 길어요");
  });

  it("대소문자를 가리지 않고 여러 낱말 중 가장 먼저 나오는 곳을 쓴다", () => {
    const text = `${"x".repeat(80)} Claude 이야기 ${"y".repeat(10)} 회의록`;
    const out = boardSnippet(text, "회의록 claude");
    expect(out).toContain("Claude 이야기");
  });

  it("본문에 검색어가 없으면(제목만 일치) 본문 앞부분을 쓴다", () => {
    const out = boardSnippet("짧은 본문", "회의록");
    expect(out).toBe("짧은 본문");
  });

  it("빈 본문은 빈 문자열", () => {
    expect(boardSnippet("", "회의록")).toBe("");
  });

  it("공백과 줄바꿈을 한 칸으로 줄인다", () => {
    expect(boardSnippet("회의록\n\n  정리", "회의록")).toBe("회의록 정리");
  });
});

const ITEM = {
  id: 12,
  href: "/board/12",
  category: "질문",
  title: "회의록 요약이 길어요",
  snippet: "… 세 줄로 …",
  author: "새내기",
  commentCount: 4,
  date: "12.06",
};

describe("parseBoardSearchResponse", () => {
  it("올바른 응답을 그대로 돌려준다", () => {
    expect(parseBoardSearchResponse({ total: 4, items: [ITEM] })).toEqual({ total: 4, items: [ITEM] });
  });

  it("모양이 틀리면 null", () => {
    for (const bad of [
      null,
      "x",
      { total: "4", items: [] },
      { total: -1, items: [] },
      { total: 1, items: "x" },
      { total: 1, items: [{ ...ITEM, id: "12" }] },
      { total: 1, items: [{ ...ITEM, href: "https://evil.test/x" }] },
      { total: 1, items: [{ ...ITEM, href: "//evil.test/x" }] },
      { total: 1, items: [{ ...ITEM, commentCount: undefined }] },
    ]) {
      expect(parseBoardSearchResponse(bad)).toBeNull();
    }
  });

  it("항목은 최대 3개까지만 받는다", () => {
    const items = [1, 2, 3, 4].map((id) => ({ ...ITEM, id, href: `/board/${id}` }));
    expect(parseBoardSearchResponse({ total: 4, items })?.items).toHaveLength(3);
  });
});

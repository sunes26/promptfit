import { describe, expect, it } from "vitest";
import { vaultOpenTarget } from "./open-target";
import { boardSourceRef, lessonSourceRef, templateSourceRef } from "./source";

describe("vaultOpenTarget", () => {
  it("ChatGPT는 ?prompt=로 입력칸만 채운다(바로 보내지 않음)", () => {
    expect(vaultOpenTarget("chatgpt", "안녕 a&b")).toEqual({
      url: `https://chatgpt.com/?prompt=${encodeURIComponent("안녕 a&b")}`,
      copyFirst: false,
    });
  });

  it("Claude는 미리 채우기를 확인하지 못해 복사한 뒤 새 대화를 연다", () => {
    expect(vaultOpenTarget("claude", "x")).toEqual({ url: "https://claude.ai/new", copyFirst: true });
  });

  it("Gemini는 복사한 뒤 연다", () => {
    expect(vaultOpenTarget("gemini", "x")).toEqual({ url: "https://gemini.google.com/app", copyFirst: true });
  });

  it("주소가 2,000자를 넘으면 ChatGPT도 복사 후 열기", () => {
    expect(vaultOpenTarget("chatgpt", "가".repeat(400))).toEqual({ url: "https://chatgpt.com/", copyFirst: true });
  });
});

describe("source refs", () => {
  it("템플릿은 템플릿 id 그대로", () => {
    expect(templateSourceRef("meeting-notes")).toBe("meeting-notes");
  });

  it("게시판은 글 번호와 글 지문으로 만들고, 같은 글이면 같은 키", () => {
    const a = boardSourceRef(42, "첫째 프롬프트");
    expect(a).toMatch(/^post:42:[0-9a-z]+-[0-9a-z]+$/);
    expect(boardSourceRef(42, "  첫째 프롬프트\n")).toBe(a);
  });

  it("한 글의 프롬프트 상자가 둘이면 키가 다르다", () => {
    expect(boardSourceRef(42, "첫째")).not.toBe(boardSourceRef(42, "둘째"));
    expect(boardSourceRef(42, "첫째")).not.toBe(boardSourceRef(43, "첫째"));
    expect(boardSourceRef(42, "가".repeat(8000)).length).toBeLessThanOrEqual(200);
  });

  it("강의 예시는 강 id와 글 지문으로 만들고, 같은 글이면 같은 키", () => {
    const a = lessonSourceRef("beginner-04", "너는 상담 매니저야.");
    expect(a).toMatch(/^lesson:beginner-04:[0-9a-z]+-[0-9a-z]+$/);
    expect(lessonSourceRef("beginner-04", "너는 상담 매니저야.")).toBe(a);
    expect(lessonSourceRef("beginner-04", "다른 글")).not.toBe(a);
    expect(a.length).toBeLessThanOrEqual(200);
  });

  it("아주 긴 강 id도 200자를 넘지 않는다", () => {
    expect(lessonSourceRef("x".repeat(300), "t").length).toBeLessThanOrEqual(200);
  });
});

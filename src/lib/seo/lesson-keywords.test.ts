import { describe, expect, it } from "vitest";
import { lessonKeywords } from "./lesson-keywords";

describe("lessonKeywords", () => {
  it("코스 이름과 도구 이름을 짧은 낱말로 돌려준다", () => {
    expect(lessonKeywords({ courseTitle: "초급 코스", tools: ["chatgpt", "claude", "gemini"] })).toEqual([
      "초급 코스",
      "ChatGPT",
      "Claude",
      "Gemini",
    ]);
  });

  it("기타·알 수 없는 도구와 중복은 뺀다", () => {
    expect(lessonKeywords({ courseTitle: "초급 코스", tools: ["etc", "zzz", "claude", "claude"] })).toEqual([
      "초급 코스",
      "Claude",
    ]);
  });

  it("입력을 바꾸지 않는다", () => {
    const tools = ["claude"] as const;
    lessonKeywords({ courseTitle: "a", tools });
    expect(tools).toEqual(["claude"]);
  });
});

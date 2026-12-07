import { describe, expect, it } from "vitest";
import { expandQuery } from "./synonyms";

describe("expandQuery 한글 음역 별칭", () => {
  it.each([
    ["깃허브", "github"],
    ["슬랙", "slack"],
    ["노션", "notion"],
    ["피그마", "figma"],
    ["구글", "google"],
    ["유튜브", "youtube"],
    ["스트라이프", "stripe"],
    ["수파베이스", "supabase"],
    ["클라우드플레어", "cloudflare"],
    ["블렌더", "blender"],
  ])("%s 검색어에 %s를 덧붙인다", (query, english) => {
    expect(expandQuery(query).split(" ")).toContain(english);
  });

  it("이미 영문이 있으면 중복해서 붙이지 않는다", () => {
    expect(expandQuery("깃허브 github")).toBe("깃허브 github");
  });

  it("관련 없는 검색어는 그대로 둔다", () => {
    expect(expandQuery("보고서 쓰기")).not.toContain("github");
  });
});

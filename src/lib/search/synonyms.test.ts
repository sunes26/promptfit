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

describe("expandQuery 템플릿 주제 별칭", () => {
  it.each([
    ["ppt 만들기", "슬라이드"],
    ["파워포인트", "발표"],
    ["vba", "매크로"],
    ["유튜브 자막", "자막"],
    ["srt", "영상"],
    ["인스타 글", "캡션"],
    ["띄어쓰기 고치기", "맞춤법"],
    ["영작 첨삭", "첨삭"],
    ["업무일지", "보고"],
    ["자소서 다듬기", "자기소개서"],
    ["코드 리뷰", "검토"],
    ["부고 문자", "경조사"],
    ["쇼츠 기획", "세로"],
    ["스프레드시트 수식", "구글"],
    ["지출 정리", "가계부"],
  ])("%s 검색어에 %s를 덧붙인다", (query, added) => {
    expect(expandQuery(query).split(" ")).toContain(added);
  });

  it.each([
    ["업무 자동화", "매크로"],
    ["유튜브 영상 강의", "자막"],
    ["보고서 쓰기", "슬라이드"],
    ["유튜브 영상 강의", "세로"],
  ])("%s 검색어에는 %s를 붙이지 않는다", (query, word) => {
    expect(expandQuery(query).split(" ")).not.toContain(word);
  });
});

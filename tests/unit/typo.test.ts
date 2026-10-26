import { describe, expect, it } from "vitest";
import { buildVocabulary, COMMON_TERMS, editDistance, suggestTerms, toUnits, wordsOf } from "@/lib/search/typo";

const vocab = buildVocabulary({
  titles: ["ChatGPT로 회의록 정리하고 할 일 뽑기", "엑셀 수식 만들기", "업무 사과 메일"],
  tools: ["ChatGPT", "Claude", "Gemini"],
  extra: COMMON_TERMS,
});

describe("toUnits", () => {
  it("한글 음절을 자모로 푼다", () => {
    expect(toUnits("록")).toEqual(["ㄹ", "ㅗ", "ㄱ"]);
    expect(toUnits("가")).toEqual(["ㄱ", "ㅏ"]);
  });
  it("영문은 소문자로, 공백·기호는 버린다", () => {
    expect(toUnits("Chat-GPT ")).toEqual(["c", "h", "a", "t", "g", "p", "t"]);
  });
});

describe("editDistance", () => {
  it("같으면 0", () => expect(editDistance("회의록", "회의록")).toBe(0));
  it("자모 하나만 다르면 1", () => expect(editDistance("회의룩", "회의록")).toBe(1));
  it("받침 하나 차이는 1", () => expect(editDistance("회의로", "회의록")).toBe(1));
  it("인접한 두 글자 교환은 1", () => expect(editDistance("chatgtp", "chatgpt")).toBe(1));
  it("대소문자는 구분하지 않는다", () => expect(editDistance("CLAUDE", "claude")).toBe(0));
  it("빈 문자열과는 길이만큼", () => expect(editDistance("", "gpt")).toBe(3));
});

describe("wordsOf", () => {
  it("제목에서 낱말을 뽑고 한 글자·숫자는 버린다", () => {
    expect(wordsOf("ChatGPT·Claude·Gemini 가입하고 첫 대화 3가지")).toEqual([
      "ChatGPT",
      "Claude",
      "Gemini",
      "가입하고",
      "대화",
      "3가지",
    ]);
  });
});

describe("buildVocabulary", () => {
  it("대소문자가 다른 중복을 합친다", () => {
    const v = buildVocabulary({ titles: ["chatgpt 사용"], tools: ["ChatGPT"] });
    expect(v.filter((t) => t.toLowerCase() === "chatgpt")).toEqual(["ChatGPT"]);
  });
});

describe("suggestTerms", () => {
  it("chatgtp → ChatGPT", () => expect(suggestTerms("chatgtp", vocab)[0]).toBe("ChatGPT"));
  it("회의룩 → 회의록", () => expect(suggestTerms("회의룩", vocab)[0]).toBe("회의록"));
  it("claud → Claude", () => expect(suggestTerms("claud", vocab)[0]).toBe("Claude"));
  it("제미나 → 제미나이 후보를 낼 수 있게 사전에 있으면 추천", () => {
    const v = buildVocabulary({ titles: [], tools: [], extra: ["제미나이"] });
    expect(suggestTerms("제미나", v)).toEqual(["제미나이"]);
  });
  it("띄어 쓴 낱말은 낱말별로 고친다", () => {
    expect(suggestTerms("chatgtp 사용법", vocab)).toContain("ChatGPT");
  });
  it("정확히 있는 낱말은 추천하지 않는다", () => {
    expect(suggestTerms("회의록", vocab)).toEqual([]);
  });
  it("전혀 다른 낱말은 추천하지 않는다", () => {
    expect(suggestTerms("zzzzzz", vocab)).toEqual([]);
  });
  it("최대 3개까지만", () => {
    const v = buildVocabulary({ titles: [], tools: [], extra: ["가나다", "가나라", "가나마", "가나바", "가나사"] });
    expect(suggestTerms("가나자", v).length).toBe(3);
  });
  it("빈 검색어는 빈 배열", () => expect(suggestTerms("   ", vocab)).toEqual([]));
});

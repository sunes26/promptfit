import { describe, expect, it, vi } from "vitest";
import { buildSearchIndex } from "@/lib/search/build-index";
import { runSearch, vocabularySources } from "@/lib/search/query";
import { buildVocabulary, COMMON_TERMS, suggestTerms } from "@/lib/search/typo";
import { expandQuery } from "@/lib/search/synonyms";

// 실제로 공개되는 글(approved)만으로 검색 품질을 본다. 초안은 운영 빌드에서 빠지기 때문이다.
vi.stubEnv("CONTENT_SHOW_DRAFTS", "0");
const index = buildSearchIndex();

/** [검색어, 상위 3위 안에 있어야 할 문서 id] */
const CASES: ReadonlyArray<readonly [string, string]> = [
  ["회의록", "prompt-meeting-minutes"],
  ["회의록을", "prompt-meeting-minutes"],
  ["회의록 정리는 어떻게 하나요", "prompt-meeting-minutes"],
  ["회의록 할 일 뽑기", "guide-chatgpt-meeting-notes"],
  ["엑셀수식", "prompt-excel-formula"],
  ["엑셀 수식 만들기", "prompt-excel-formula"],
  ["엑셀 함수", "prompt-excel-formula"],
  ["사과메일", "prompt-apology-email"],
  ["거래처 이메일 죄송합니다", "prompt-apology-email"],
  ["보고서 요약", "prompt-report-one-page"],
  ["보고서 한 장으로", "prompt-report-one-page"],
  ["지피티 회의록", "guide-chatgpt-meeting-notes"],
  ["챗지피티 가입", "beginner-02"],
  ["gpt 회의록 정리", "guide-chatgpt-meeting-notes"],
  ["클로드 프로젝트", "guide-claude-features"],
  ["claude project", "guide-claude-features"],
  ["제미나이 딥리서치", "guide-gemini-features"],
  ["gemini 리서치 보고서", "guide-gemini-features"],
  ["좋은 질문 구체적으로", "beginner-03"],
  ["AI 처음 시작", "beginner-01"],
  ["chatgtp 회의록", "guide-chatgpt-meeting-notes"],
  ["회의룩 정리", "prompt-meeting-minutes"],
  ["gemeni 딥리서치", "guide-gemini-features"],
];

describe("검색어 품질(실제 콘텐츠 인덱스)", () => {
  it("검색어 20개 이상을 다룬다", () => {
    expect(CASES.length).toBeGreaterThanOrEqual(20);
  });

  it.each(CASES)("「%s」 → %s 가 상위 3위 안", (query, expected) => {
    const top = runSearch(index, query).hits.slice(0, 3).map((h) => h.id);
    expect(top).toContain(expected);
  });

  it("엉뚱한 낱말은 결과가 없다", () => {
    expect(runSearch(index, "zzzzqqq").hits).toEqual([]);
  });

  it("결과에 마지막 확인 날짜와 요약이 있다", () => {
    const hit = runSearch(index, "회의록").hits[0];
    expect(hit?.verified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(hit?.snippet.length).toBeGreaterThan(0);
  });
});

describe("expandQuery", () => {
  it("별칭에 정식 이름을 덧붙인다", () => {
    expect(expandQuery("지피티")).toContain("chatgpt");
    expect(expandQuery("클로드")).toContain("claude");
    expect(expandQuery("제미나이")).toContain("gemini");
  });
  it("군더더기 낱말은 뺀다", () => {
    expect(expandQuery("회의록 정리 방법")).not.toContain("방법");
  });
  it("빈 검색어는 그대로", () => {
    expect(expandQuery("  ").trim()).toBe("");
  });
});

describe("오타 도움말(실제 인덱스)", () => {
  it("결과가 없는 오타에 올바른 낱말을 추천한다", () => {
    expect(runSearch(index, "엑샐").hits).toEqual([]);
    const { titles, tools } = vocabularySources(index);
    const vocab = buildVocabulary({ titles, tools, extra: COMMON_TERMS });
    expect(suggestTerms("엑샐", vocab)).toContain("엑셀");
    expect(suggestTerms("클로우드", vocab).length).toBeLessThanOrEqual(3);
  });
});

describe("오타 도움말은 결과가 있어도 오타일 때만 뜬다", () => {
  const { titles, tools } = vocabularySources(index);
  const vocab = buildVocabulary({ titles, tools, extra: COMMON_TERMS });
  const TYPO = new Set(["chatgtp 회의록", "회의룩 정리", "gemeni 딥리서치"]);

  it("회의룩 → 회의록 (결과가 있어도 추천)", () => {
    expect(runSearch(index, "회의룩").hits.length).toBeGreaterThan(0);
    expect(suggestTerms("회의룩", vocab)[0]).toBe("회의록");
  });

  it.each(CASES.filter(([q]) => !TYPO.has(q)).map(([q]) => q))("「%s」에는 추천이 없다", (query) => {
    expect(suggestTerms(query, vocab)).toEqual([]);
  });
});

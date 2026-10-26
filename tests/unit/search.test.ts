import MiniSearch from "minisearch";
import { describe, expect, it } from "vitest";
import { buildSearchDocs, buildSearchIndex, excerptFromMdx } from "@/lib/search/build-index";
import { splitHighlight } from "@/lib/search/highlight";
import { SEARCH_OPTIONS, type SearchDoc } from "@/lib/search/options";
import { tokenize } from "@/lib/search/tokenize";

const docs: SearchDoc[] = [
  {
    id: "p1",
    type: "prompt",
    title: "회의록 정리",
    description: "회의 메모를 결정 사항과 할 일 표로 정리하는 프롬프트.",
    tools: ["chatgpt"],
    url: "/prompts/meeting-minutes",
    text: "아래 회의록을 팀장님 보고용으로 정리해 줘.",
  },
  {
    id: "p2",
    type: "prompt",
    title: "사과 메일",
    description: "거래처에 보내는 사과 메일 초안을 써 주는 프롬프트.",
    tools: ["claude"],
    url: "/prompts/apology-email",
    text: "정중하게 사과하는 메일을 써 줘.",
  },
];

describe("tokenize", () => {
  it("한글은 글자 2개씩 겹쳐 자른다", () => {
    expect(tokenize("회의록")).toEqual(["회의", "의록"]);
  });

  it("영문은 소문자 낱말로 자른다", () => {
    expect(tokenize("ChatGPT 사용법")).toEqual(["chatgpt", "사용", "용법"]);
  });

  it("영문에 붙은 한 글자 조사는 버린다", () => {
    expect(tokenize("ChatGPT를")).toEqual(["chatgpt"]);
  });

  it("빈 문자열은 빈 배열", () => {
    expect(tokenize("   ")).toEqual([]);
  });
});

describe("검색 인덱스", () => {
  const index = buildSearchIndex(docs);

  it("회의록 문서를 찾는다", () => {
    const hits = index.search("회의록");
    expect(hits[0]?.id).toBe("p1");
  });

  it("조사가 붙은 검색어도 찾는다", () => {
    const hits = index.search("회의록을");
    expect(hits.map((h) => h.id)).toContain("p1");
    expect(hits.map((h) => h.id)).not.toContain("p2");
  });

  it("JSON으로 저장했다가 불러와도 같은 결과를 낸다", () => {
    const loaded = MiniSearch.loadJSON<SearchDoc>(JSON.stringify(index), SEARCH_OPTIONS);
    expect(loaded.search("사과 메일")[0]?.id).toBe("p2");
  });

  it("본문 전체가 아니라 요약만 싣는다", () => {
    const real = buildSearchDocs();
    expect(real.length).toBeGreaterThan(0);
    for (const d of real) expect(Array.from(d.text).length).toBeLessThanOrEqual(600);
  });
});

describe("excerptFromMdx", () => {
  it("MDX 태그와 마크다운 기호를 걷어낸다", () => {
    const out = excerptFromMdx("<Concept>\n## 제목\n**굵게** [링크](/a) 글\n</Concept>");
    expect(out).toBe("제목 굵게 링크 글");
  });
});

describe("splitHighlight", () => {
  it("조사를 뗀 검색어를 강조한다", () => {
    const parts = splitHighlight("회의록 정리", "회의록을");
    expect(parts.find((p) => p.match)?.text).toBe("회의록");
  });
});

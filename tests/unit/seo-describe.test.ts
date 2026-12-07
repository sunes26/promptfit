import { describe, expect, it } from "vitest";
import { cutAtWord, composeItemDescription, audienceSentence } from "@/lib/seo/describe";
import { itemNameFontSize, itemOgText } from "@/lib/seo/item-og-image";

describe("cutAtWord", () => {
  it("returns short text unchanged", () => {
    expect(cutAtWord("짧은 글", 10)).toBe("짧은 글");
  });

  it("never leaves a partial word at the end", () => {
    expect(cutAtWord("가나다 라마바 사아자", 6)).toBe("가나다");
    expect(cutAtWord("가나다 라마바 사아자", 8)).toBe("가나다 라마바");
  });

  it("drops trailing commas and middle dots left by the cut", () => {
    expect(cutAtWord("가나다, 라마바 사아자", 7)).toBe("가나다");
  });

  it("hard-cuts a single word longer than the limit", () => {
    expect(cutAtWord("가나다라마바사", 4)).toBe("가나다라");
  });
});

describe("audienceSentence", () => {
  it("turns a trailing 분 into a complete sentence", () => {
    expect(audienceSentence("AI가 내 취향을 기억하길 바라는 분")).toBe("AI가 내 취향을 기억하길 바라는 분께 좋아요.");
  });

  it("keeps text that already ends with sentence punctuation", () => {
    expect(audienceSentence("처음 쓰는 분이에요.")).toBe("처음 쓰는 분이에요.");
    expect(audienceSentence("정말 좋아요!")).toBe("정말 좋아요!");
  });

  it("prefixes a label and closes other noun phrases", () => {
    expect(audienceSentence("웹앱을 만들며 확인하고 싶은 개발자")).toBe("대상: 웹앱을 만들며 확인하고 싶은 개발자.");
  });
});

describe("composeItemDescription", () => {
  it("completes the audience for the real mcp/memory entry", () => {
    const text = composeItemDescription(
      "기억하기",
      "대화에서 알려 준 사실을 저장해 두고 다음에 꺼내 써요.",
      "대화가 바뀌어도 AI가 내 정보와 취향을 기억하길 바라는 분",
    );
    expect(text).toBe(
      "기억하기: 대화에서 알려 준 사실을 저장해 두고 다음에 꺼내 써요. 대화가 바뀌어도 AI가 내 정보와 취향을 기억하길 바라는 분께 좋아요.",
    );
  });

  it("closes the audience of the real mcp/pubmed entry as a labelled sentence", () => {
    const text = composeItemDescription(
      "PubMed 논문 검색",
      "PubMed·Europe PMC에서 의학 논문 초록·공개 전문·인용 지표를 가져와요. 키 없이 써요.",
      "의학·생명과학 논문을 찾아 읽고 정리해야 하는 학생, 연구자, 의료 관계자",
    );
    expect(text).toBe(
      "PubMed 논문 검색: PubMed·Europe PMC에서 의학 논문 초록·공개 전문·인용 지표를 가져와요. 키 없이 써요. 대상: 의학·생명과학 논문을 찾아 읽고 정리해야 하는 학생, 연구자, 의료 관계자.",
    );
  });

  it("drops the audience instead of cutting it when the sentence would not fit", () => {
    const description = "설명을 충분히 길게 적어 둔 한 문장이에요. 두 번째 문장도 있어요.";
    const forWho = "아주 긴 대상 설명이 이어져서 백오십 자를 넘기게 되는 ".repeat(5) + "개발자";
    const text = composeItemDescription("이름", description, forWho);
    expect(text).toBe(`이름: ${description}`);
  });

  it("labels an audience that ends on a noun like 개발자 (mcp/git)", () => {
    const text = composeItemDescription("Git", "Git 기록을 읽어 줘요.", "저장소 변경 내용을 살펴보고 싶은 개발자");
    expect(text).toBe("Git: Git 기록을 읽어 줘요. 대상: 저장소 변경 내용을 살펴보고 싶은 개발자.");
  });

  it("returns the description untouched when it is long enough", () => {
    const long = "가".repeat(70);
    expect(composeItemDescription("이름", long, "개발자")).toBe(long);
  });

  it("never exceeds 150 characters", () => {
    const text = composeItemDescription("이름", "짧아요.", "단어 ".repeat(100));
    expect(text.length).toBeLessThanOrEqual(150);
  });

  it("never ends on a dangling fragment for any real catalog entry", async () => {
    const { getMcpCatalog, getSkillCatalog } = await import("@/lib/catalog");
    const items = [...getMcpCatalog().items, ...getSkillCatalog().items];
    for (const item of items) {
      const text = composeItemDescription(item.name, item.description, item.details?.forWho ?? null);
      expect(text.length).toBeLessThanOrEqual(150);
      if (text !== item.description) expect(text).toMatch(/[.!?]$|요$|다$/u);
    }
  });
});

describe("item og image helpers", () => {
  it("shrinks the name size as it gets longer", () => {
    expect(itemNameFontSize("짧은 이름")).toBeGreaterThan(itemNameFontSize("조금 더 긴 이름을 가진 스킬 이름"));
    expect(itemNameFontSize("가".repeat(40))).toBe(60);
  });

  it("collects every Korean glyph the image draws", () => {
    const text = itemOgText("스킬", { name: "문서 함께 쓰기", category: "글쓰기" });
    for (const ch of ["프", "롬", "핏", "스", "킬", "문", "글"]) expect(text).toContain(ch);
  });
});

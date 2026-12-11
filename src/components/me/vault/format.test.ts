import { describe, expect, it } from "vitest";
import { makeItem } from "./fixtures";
import { blankCountLabel, cardMeta, detailMeta, emptyBlankWarning, monthDay, modifiedLabel, subjectParticle } from "./format";

// 2026-12-10 12:00 한국 시간
const NOW = new Date("2026-12-10T03:00:00.000Z");

describe("monthDay", () => {
  it("한국 시간 기준 월.일로 쓴다", () => {
    expect(monthDay("2026-12-09T01:00:00.000Z")).toBe("12.09");
    // UTC로는 12-09 16:00이지만 한국은 12-10 01:00
    expect(monthDay("2026-12-09T16:00:00.000Z")).toBe("12.10");
  });

  it("읽을 수 없으면 빈 글자", () => {
    expect(monthDay("nope")).toBe("");
  });
});

describe("modifiedLabel", () => {
  it("수정한 적 없으면 저장, 오늘이면 시각을 붙인다", () => {
    const item = makeItem();
    expect(modifiedLabel(item, NOW)).toBe("12.09 저장");
    const today = makeItem({ createdAt: "2026-12-10T00:40:00.000Z", updatedAt: "2026-12-10T00:40:00.000Z" });
    expect(modifiedLabel(today, NOW)).toBe("오늘 09:40 저장");
  });

  it("수정했으면 수정으로 쓴다", () => {
    const edited = makeItem({ updatedAt: "2026-12-10T00:40:00.000Z" });
    expect(modifiedLabel(edited, NOW)).toBe("오늘 09:40 수정");
    const old = makeItem({ updatedAt: "2026-12-09T05:00:00.000Z" });
    expect(modifiedLabel(old, NOW)).toBe("12.09 수정");
  });
});

describe("blankCountLabel / cardMeta", () => {
  it("빈칸 개수를 센다", () => {
    expect(blankCountLabel("[a] 와 {b} 와 [a]")).toBe("빈칸 2개");
    expect(blankCountLabel("그냥 글")).toBe("빈칸 없음");
  });

  it("카드 메타는 출처 · 빈칸 · 날짜 순서다", () => {
    expect(cardMeta(makeItem({ body: "[가] [나]" }), NOW)).toBe("템플릿에서 · 빈칸 2개 · 12.09 저장");
    expect(cardMeta(makeItem({ sourceType: "custom", body: "글" }), NOW)).toBe("직접 작성 · 빈칸 없음 · 12.09 저장");
  });

  it("'내 버전' 글자를 쓰지 않는다", () => {
    expect(cardMeta(makeItem(), NOW)).not.toContain("내 버전");
  });
});

describe("detailMeta", () => {
  it("저장일과 수정 시각을 이어 쓴다", () => {
    const item = makeItem({ updatedAt: "2026-12-10T00:40:00.000Z" });
    expect(detailMeta(item, NOW)).toBe("12.09 저장 · 오늘 09:40 수정");
  });

  it("수정한 적이 없으면 저장일만 쓴다", () => {
    expect(detailMeta(makeItem(), NOW)).toBe("12.09 저장");
  });
});

describe("subjectParticle / emptyBlankWarning", () => {
  it("받침에 따라 이·가를 고른다", () => {
    expect(subjectParticle("이름")).toBe("이");
    expect(subjectParticle("회사")).toBe("가");
    expect(subjectParticle("ABC")).toBe("이");
    expect(subjectParticle("")).toBe("이");
  });

  it("비어 있는 빈칸 안내 문장을 만든다", () => {
    expect(emptyBlankWarning(["여기에 회의 메모 붙여 넣기"])).toBe(
      "빈칸 1개가 비어 있어요. 이대로 복사하면 [여기에 회의 메모 붙여 넣기]가 글자 그대로 들어가요.",
    );
    expect(emptyBlankWarning(["이름", "회사"])).toBe(
      "빈칸 2개가 비어 있어요. 이대로 복사하면 [이름], [회사]가 글자 그대로 들어가요.",
    );
    expect(emptyBlankWarning(["a", "b", "c", "d", "e"])).toContain("[a], [b], [c] 외 2개가 글자 그대로");
  });
});

import path from "node:path";
import { describe, expect, it } from "vitest";
import { collectChars, FIXED_CHARS } from "../../scripts/font-chars.mjs";

const FIXTURE = path.resolve(__dirname, "../fixtures/font-chars");

describe("collectChars", () => {
  const chars = collectChars(FIXTURE);

  it("content 아래 모든 파일의 글자를 모은다", () => {
    for (const ch of "가나다") expect(chars).toContain(ch);
  });

  it("src 아래 ts·tsx·json 등 지정한 확장자만 읽는다", () => {
    for (const ch of "한글큐뷁") expect(chars).toContain(ch);
    expect(chars).not.toContain("졸");
    expect(chars).not.toContain("졺");
  });

  it("고정 글자(ASCII·호환 자모·기호)를 항상 넣는다", () => {
    for (const ch of ["A", "~", "ㄱ", "ㅎ", "·", "→", "※", "①", "⑩", "★", "…", "“", "”", "‘", "’", "「", "」"]) {
      expect(chars).toContain(ch);
    }
    expect([...FIXED_CHARS].length).toBeGreaterThan(190);
  });

  it("중복과 공백 문자(줄바꿈·탭)를 빼고 정렬해서 돌려준다", () => {
    const list = [...chars];
    expect(new Set(list).size).toBe(list.length);
    expect(chars).not.toMatch(/[\n\r\t]/);
    expect(list).toEqual([...list].sort((a, b) => a.codePointAt(0)! - b.codePointAt(0)!));
  });

  it("없는 폴더는 건너뛴다", () => {
    const empty = collectChars(path.join(FIXTURE, "nope"));
    expect([...empty]).toHaveLength(new Set(FIXED_CHARS).size);
  });
});

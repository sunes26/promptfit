import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkRepo, findMissing, formatReport, readCoverage } from "../../scripts/font-subset-check.mjs";

const FONT = path.resolve(__dirname, "../../src/app/fonts/PretendardSubset.woff2");

describe("findMissing (메모리 입력)", () => {
  const coverage = new Set([..."가나다abc "].map((c) => c.codePointAt(0)!));

  it("글꼴에 없는 글자를 코드 포인트·파일과 함께 코드 순서로 돌려준다", () => {
    const result = findMissing(
      [
        { file: "a.ts", text: "가나뷁" },
        { file: "b.ts", text: "뷁펌" },
      ],
      coverage,
    );
    expect(result.map((m) => m.ch)).toEqual(["뷁", "펌"]);
    expect(result[0]).toMatchObject({ code: 0xbdc1, files: ["a.ts", "b.ts"] });
  });

  it("모두 있으면 빈 목록이다", () => {
    expect(findMissing([{ file: "a.ts", text: "가나다 abc" }], coverage)).toEqual([]);
  });

  it("줄바꿈·탭·제로폭 문자 같은 안 그려지는 글자는 무시한다", () => {
    expect(findMissing([{ file: "a.ts", text: "가\n\t\r​ " }], coverage)).toEqual([]);
  });

  it("파일 목록은 maxFiles개까지만 담는다", () => {
    const entries = ["1", "2", "3", "4"].map((n) => ({ file: `${n}.ts`, text: "뷁" }));
    expect(findMissing(entries, coverage, 2)[0].files).toEqual(["1.ts", "2.ts"]);
  });
});

describe("formatReport", () => {
  it("없는 글자가 없으면 통과 문구를 돌려준다", () => {
    expect(formatReport([])).toContain("없어요");
  });

  it("글자·U+코드·파일을 한 줄에 적는다", () => {
    expect(formatReport([{ ch: "뷁", code: 0xbdc1, files: ["a.ts"] }])).toContain("뷁  U+BDC1  a.ts");
  });
});

describe("readCoverage (실제 woff2)", () => {
  const coverage = readCoverage(fs.readFileSync(FONT));

  it("기본 글자(영문·한글·고정 기호)를 가진다", () => {
    for (const ch of "Aa1ㄱ→「") expect(coverage.has(ch.codePointAt(0)!)).toBe(true);
  });

  it("서브셋에 넣지 않을 글자(사설 영역)는 없다", () => {
    expect(coverage.has(0xe000)).toBe(false);
  });

  it("WOFF2가 아니면 오류를 낸다", () => {
    expect(() => readCoverage(Buffer.from("not a font at all, definitely not woff2......"))).toThrow();
  });
});

// 실제 저장소 상태 검사. 뉴스 데이터를 고친 뒤 서브셋을 아직 다시 만들지 않았으면 실패할 수 있어 환경 변수로만 켠다.
describe.runIf(process.env.FONT_SUBSET_STRICT === "1")("저장소 서브셋 검사 (FONT_SUBSET_STRICT=1)", () => {
  it("사이트 글자가 모두 서브셋에 있다", () => {
    expect(formatReport(checkRepo())).toBe(formatReport([]));
  });
});

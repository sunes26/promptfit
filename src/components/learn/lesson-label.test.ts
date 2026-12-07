import { describe, expect, it } from "vitest";
import { lessonLabel, withSubjectParticle } from "./lesson-label";

describe("lessonLabel", () => {
  it("코드가 없으면 N강", () => expect(lessonLabel({ order: 6 })).toBe("6강"));
  it("코드 0은 0번 카드", () => expect(lessonLabel({ order: 1, code: "0" })).toBe("0번 카드"));
  it("숫자 코드는 N강", () => expect(lessonLabel({ order: 12, code: "12" })).toBe("12강"));
  it("선택 트랙은 선택 코드", () => {
    expect(lessonLabel({ order: 101, code: "M1", track: "optional" })).toBe("선택 M1");
    expect(lessonLabel({ order: 101, track: "optional" })).toBe("선택 101");
  });
  it("코어의 문자 코드는 그대로", () => expect(lessonLabel({ order: 3, code: "E0" })).toBe("E0"));
});

describe("withSubjectParticle", () => {
  it("받침에 맞춰 이/가를 붙인다", () => {
    expect(withSubjectParticle("6강")).toBe("6강이");
    expect(withSubjectParticle("0번 카드")).toBe("0번 카드가");
    expect(withSubjectParticle("선택 M1")).toBe("선택 M1이");
    expect(withSubjectParticle("선택 M2")).toBe("선택 M2가");
    expect(withSubjectParticle("선택 M4")).toBe("선택 M4가");
    expect(withSubjectParticle("선택 E0")).toBe("선택 E0이");
  });
});

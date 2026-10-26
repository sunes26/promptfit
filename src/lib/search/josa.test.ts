import { describe, expect, it } from "vitest";
import { directionParticle, objectParticle } from "./josa";

describe("조사", () => {
  it("을/를", () => {
    expect(objectParticle("회의록")).toBe("을");
    expect(objectParticle("프롬프트")).toBe("를");
    expect(objectParticle("ChatGPT")).toBe("을(를)");
  });
  it("으로/로", () => {
    expect(directionParticle("회의록")).toBe("으로");
    expect(directionParticle("메일")).toBe("로");
    expect(directionParticle("요약")).toBe("으로");
    expect(directionParticle("엑셀")).toBe("로");
    expect(directionParticle("프롬프트")).toBe("로");
    expect(directionParticle("Claude")).toBe("(으)로");
  });
});

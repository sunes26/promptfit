import { describe, expect, it } from "vitest";
import { countBlanks, fillSegments, fillTemplate } from "./fillTemplate";

const vars = [
  { key: "name", label: "받는 사람" },
  { key: "date", label: "날짜" },
];

describe("fillTemplate", () => {
  it("{{key}}를 값으로 바꾼다", () => {
    expect(fillTemplate("{{name}}께", { name: "김 과장님" }, vars)).toBe("김 과장님께");
  });

  it("값이 없거나 공백이면 [라벨]로 남긴다", () => {
    expect(fillTemplate("{{name}} / {{date}}", { date: "   " }, vars)).toBe("[받는 사람] / [날짜]");
  });

  it("라벨 정보가 없으면 key를 쓴다", () => {
    expect(fillTemplate("{{x}}", {})).toBe("[x]");
  });

  it("같은 key가 여러 번 나와도 모두 바꾼다", () => {
    expect(fillTemplate("{{name}}, {{name}}", { name: "A" }, vars)).toBe("A, A");
  });

  it("값의 특수 패턴($&, $1, 중괄호)이 그대로 들어간다", () => {
    expect(fillTemplate("[{{name}}]", { name: "$& $1 {{date}} \d+" }, vars)).toBe("[$& $1 {{date}} \d+]");
  });

  it("프로토타입 키는 값으로 보지 않는다", () => {
    expect(fillTemplate("{{toString}}", {})).toBe("[toString]");
  });

  it("값 양끝 공백은 지운다", () => {
    expect(fillTemplate("{{name}}", { name: "  A  " }, vars)).toBe("A");
  });
});

describe("fillSegments / countBlanks", () => {
  it("글자·채움·빈칸 조각으로 나눈다", () => {
    expect(fillSegments("a {{name}} b {{date}}", { name: "X" }, vars)).toEqual([
      { kind: "text", value: "a " },
      { kind: "filled", key: "name", value: "X" },
      { kind: "text", value: " b " },
      { kind: "blank", key: "date", label: "날짜" },
    ]);
  });

  it("남은 빈칸은 서로 다른 key 기준으로 센다", () => {
    expect(countBlanks("{{name}} {{name}} {{date}}", {})).toBe(2);
    expect(countBlanks("{{name}} {{name}} {{date}}", { name: "A" })).toBe(1);
  });
});

import { describe, expect, it } from "vitest";
import {
  detectBlanks,
  emptyBlanks,
  fillBlanks,
  findBlankTokens,
  pruneBlankValues,
  segmentBlanks,
  templateToBody,
  templateValuesByLabel,
} from "./blanks";

describe("findBlankTokens", () => {
  it("{말}과 [말]을 모두 찾고 위치를 돌려준다", () => {
    const text = "{팀 이름} 팀장님께 [말투]로";
    expect(findBlankTokens(text)).toEqual([
      { label: "팀 이름", start: 0, end: 6, open: "{" },
      { label: "말투", start: 12, end: 16, open: "[" },
    ]);
  });

  it("라벨 앞뒤 공백은 지운다", () => {
    expect(findBlankTokens("[  담당자 이름 ]")[0]?.label).toBe("담당자 이름");
  });

  it("빈 괄호와 공백뿐인 괄호는 빈칸이 아니다", () => {
    expect(findBlankTokens("{} [] {   } [ ]")).toEqual([]);
  });

  it("마크다운 링크 [텍스트](url)와 이미지 ![alt](src)는 빈칸이 아니다", () => {
    expect(detectBlanks("자세한 건 [공식 문서](https://example.com)를 봐. ![그림](a.png) [이름]")).toEqual([
      "이름",
    ]);
  });

  it("괄호 뒤에 공백을 두고 오는 (설명)은 링크가 아니므로 빈칸이다", () => {
    expect(detectBlanks("[이름] (필수)")).toEqual(["이름"]);
  });

  it("중첩되면 가장 안쪽 괄호만 빈칸이다", () => {
    expect(detectBlanks("{바깥 {안쪽} 끝}")).toEqual(["안쪽"]);
    expect(detectBlanks("[[두겹]]")).toEqual(["두겹"]);
    expect(detectBlanks("{섞인 [괄호] 예}")).toEqual(["괄호"]);
  });

  it("템플릿 {{key}}는 안쪽 {key}로 잡힌다", () => {
    expect(detectBlanks("{{topic}}에 대해")).toEqual(["topic"]);
  });

  it("줄바꿈을 넘는 괄호는 빈칸이 아니다", () => {
    expect(detectBlanks("{첫 줄\n둘째 줄}")).toEqual([]);
  });

  it("짝이 안 맞는 괄호는 무시한다", () => {
    expect(detectBlanks("[열기만 {닫기만] }")).toEqual([]);
    expect(detectBlanks("그냥 ] 닫기 [ 열기")).toEqual([]);
  });

  it("60자를 넘는 긴 괄호 글은 빈칸이 아니다", () => {
    expect(detectBlanks(`[${"가".repeat(61)}]`)).toEqual([]);
    expect(detectBlanks(`[${"가".repeat(60)}]`)).toHaveLength(1);
  });

  it("코드처럼 보이는 괄호(따옴표·=·;·<>)는 빈칸이 아니다", () => {
    expect(detectBlanks('{"a": 1} {x=1} [a;b] {<div>} [이름]')).toEqual(["이름"]);
  });
});

describe("detectBlanks", () => {
  it("같은 라벨은 한 번만, 처음 나온 순서대로", () => {
    expect(detectBlanks("[이름]님, {회사}의 [이름]님")).toEqual(["이름", "회사"]);
  });

  it("빈칸이 없으면 빈 배열", () => {
    expect(detectBlanks("그냥 문장이야.")).toEqual([]);
    expect(detectBlanks("")).toEqual([]);
  });
});

describe("fillBlanks", () => {
  it("값이 있는 빈칸만 바꾸고 나머지는 원문 그대로 둔다", () => {
    expect(fillBlanks("[이름]님께 {말투}로", { 이름: "김 팀장" })).toBe("김 팀장님께 {말투}로");
  });

  it("공백뿐인 값은 채우지 않은 것으로 본다", () => {
    expect(fillBlanks("[이름]", { 이름: "   " })).toBe("[이름]");
  });

  it("값의 앞뒤 공백은 지우고 $& 같은 특수 패턴은 글자 그대로 넣는다", () => {
    expect(fillBlanks("[a]", { a: "  $& $1 " })).toBe("$& $1");
  });

  it("같은 라벨은 모두 같은 값으로 채운다", () => {
    expect(fillBlanks("[이름], {이름}", { 이름: "민수" })).toBe("민수, 민수");
  });

  it("링크는 건드리지 않는다", () => {
    expect(fillBlanks("[문서](u) [문서]", { 문서: "X" })).toBe("[문서](u) X");
  });

  it("__proto__ 같은 키도 안전하게 다룬다", () => {
    expect(fillBlanks("[__proto__] [toString]", {})).toBe("[__proto__] [toString]");
  });
});

describe("segmentBlanks", () => {
  it("글자·채운 값·빈칸 조각으로 나눈다", () => {
    expect(segmentBlanks("가 [이름] 나 {회사}", { 회사: "프롬핏" })).toEqual([
      { kind: "text", value: "가 " },
      { kind: "blank", label: "이름", raw: "[이름]" },
      { kind: "text", value: " 나 " },
      { kind: "filled", label: "회사", value: "프롬핏" },
    ]);
  });
});

describe("emptyBlanks", () => {
  it("값이 비어 있는 라벨만 돌려준다", () => {
    expect(emptyBlanks("[a] [b] {c}", { a: "1", c: " " })).toEqual(["b", "c"]);
  });
});

describe("pruneBlankValues", () => {
  it("본문에 남은 라벨의 값만 남긴다(새 객체)", () => {
    const values = { a: "1", gone: "2" };
    const pruned = pruneBlankValues("[a]", values);
    expect(pruned).toEqual({ a: "1" });
    expect(values).toEqual({ a: "1", gone: "2" });
  });
});

describe("templateToBody", () => {
  it("템플릿 {{key}}를 [변수 라벨]로 바꾼다", () => {
    const variables = [
      { key: "who", label: "읽을 사람" },
      { key: "n", label: "결정 줄 수" },
    ];
    expect(templateToBody("{{who}}용으로 {{n}}줄, {{who}}", variables)).toBe(
      "[읽을 사람]용으로 [결정 줄 수]줄, [읽을 사람]",
    );
  });

  it("라벨이 없는 키는 키 이름을 쓴다", () => {
    expect(templateToBody("{{x}}", [])).toBe("[x]");
  });
});

describe("templateValuesByLabel", () => {
  it("key 기준 값을 라벨 기준으로 바꾸고 빈 값은 뺀다", () => {
    const variables = [
      { key: "who", label: "읽을 사람" },
      { key: "n", label: "결정 줄 수" },
    ];
    expect(templateValuesByLabel({ who: " 김 팀장 ", n: "  ", extra: "x" }, variables)).toEqual({
      "읽을 사람": "김 팀장",
    });
  });
});

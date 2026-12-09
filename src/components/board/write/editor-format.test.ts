import { describe, expect, it } from "vitest";
import { insertFormat } from "./editor-format";

describe("insertFormat", () => {
  it("굵게: 선택한 글자를 **로 감싸고 안쪽을 선택한다", () => {
    const r = insertFormat("안녕 세상", 3, 5, "bold");
    expect(r.text).toBe("안녕 **세상**");
    expect(r.text.slice(r.selectionStart, r.selectionEnd)).toBe("세상");
  });

  it("굵게: 선택이 없으면 자리표시 문구를 넣는다", () => {
    const r = insertFormat("", 0, 0, "bold");
    expect(r.text).toBe("**굵게**");
    expect(r.text.slice(r.selectionStart, r.selectionEnd)).toBe("굵게");
  });

  it("선택 범위가 뒤집혀 들어와도 같은 결과", () => {
    expect(insertFormat("안녕 세상", 5, 3, "bold").text).toBe("안녕 **세상**");
  });

  it("목록: 선택한 줄마다 '- '를 붙이고 이미 붙은 줄은 그대로 둔다", () => {
    const r = insertFormat("가\n- 나\n다", 0, 7, "list");
    expect(r.text).toBe("- 가\n- 나\n- 다");
  });

  it("목록: 선택이 없으면 줄 시작에 '- 항목'을 넣는다", () => {
    expect(insertFormat("", 0, 0, "list").text).toBe("- 항목");
    expect(insertFormat("앞글", 2, 2, "list").text).toBe("앞글\n- 항목");
  });

  it("링크: 선택한 글자는 문구로, 주소 칸을 선택한다", () => {
    const r = insertFormat("여기 클릭", 3, 5, "link");
    expect(r.text).toBe("여기 [클릭](https://)");
    expect(r.text.slice(r.selectionStart, r.selectionEnd)).toBe("https://");
  });

  it("링크: 선택이 없으면 링크 텍스트 자리표시를 선택한다", () => {
    const r = insertFormat("", 0, 0, "link");
    expect(r.text).toBe("[링크 텍스트](https://)");
    expect(r.text.slice(r.selectionStart, r.selectionEnd)).toBe("링크 텍스트");
  });

  it("프롬프트 블록: 선택한 글자를 ``` 펜스로 감싼다", () => {
    const r = insertFormat("질문\n요약해줘", 3, 8, "prompt");
    expect(r.text).toBe("질문\n```\n요약해줘\n```");
    expect(r.text.slice(r.selectionStart, r.selectionEnd)).toBe("요약해줘");
  });

  it("프롬프트 블록: 줄 중간이면 앞에 줄바꿈을 더한다", () => {
    expect(insertFormat("앞글", 2, 2, "prompt").text).toBe("앞글\n```\n프롬프트를 입력하세요\n```");
  });

  it("원본 문자열은 바뀌지 않는다", () => {
    const original = "abc";
    insertFormat(original, 0, 3, "bold");
    expect(original).toBe("abc");
  });
});

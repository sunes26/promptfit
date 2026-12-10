import { describe, expect, it } from "vitest";
import { validateEdit, validateWrite } from "./write-schema";

const image = (n: number) =>
  `![사진 설명](/api/board/images/${String(n).padStart(8, "0")}-e89b-42d3-a456-426614174000.png)`;
const withImages = (count: number) => Array.from({ length: count }, (_, i) => image(i + 1)).join("\n");
const LIMIT_MESSAGE = "사진은 글 하나에 10장까지 넣을 수 있어요.";

describe("본문 속 사진 수", () => {
  it("10장까지는 통과한다(작성·수정 모두)", () => {
    const body = `사진 열 장을 넣어 봤어요\n${withImages(10)}`;
    expect(validateWrite({ category: "question", title: "제목입니다", body }).ok).toBe(true);
    expect(validateEdit({ title: "제목입니다", body }).ok).toBe(true);
  });

  it("11장이면 본문 오류로 막는다(작성·수정 모두)", () => {
    const body = `사진 열한 장을 넣어 봤어요\n${withImages(11)}`;
    const written = validateWrite({ category: "question", title: "제목입니다", body });
    expect(written.ok).toBe(false);
    if (!written.ok) expect(written.errors.body).toBe(LIMIT_MESSAGE);
    const edited = validateEdit({ title: "제목입니다", body });
    expect(edited.ok).toBe(false);
    if (!edited.ok) expect(edited.errors.body).toBe(LIMIT_MESSAGE);
  });

  it("같은 사진을 여러 번 넣어도 한 장으로 센다", () => {
    const body = `같은 사진 반복해서 넣기\n${Array.from({ length: 12 }, () => image(1)).join("\n")}`;
    expect(validateEdit({ title: "제목입니다", body }).ok).toBe(true);
  });
});

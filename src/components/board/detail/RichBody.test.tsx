// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { parseBody } from "@/lib/board/body-format";
import { RichBody } from "./RichBody";

const SRC = "/api/board/images/00000000-0000-4000-8000-000000000001.jpg";

describe("RichBody 첨부 이미지", () => {
  it("설명을 고쳐 쓴 사진은 아래에 캡션을 단다", () => {
    render(<RichBody blocks={parseBody(`![엑셀 표 캡처](${SRC})`)} promptLabel="프롬프트" />);
    const img = screen.getByRole("img", { name: "엑셀 표 캡처" });
    expect(img).toHaveAttribute("src", SRC);
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img.closest("figure")?.querySelector("figcaption")).toHaveTextContent("엑셀 표 캡처");
  });

  it("자리 표시 설명(사진 설명) 그대로면 캡션을 달지 않는다", () => {
    const { container } = render(<RichBody blocks={parseBody(`![사진 설명](${SRC})`)} promptLabel="프롬프트" />);
    expect(screen.getByRole("img", { name: "사진 설명" })).toBeInTheDocument();
    expect(container.querySelector("figcaption")).toBeNull();
  });

  it("다른 사이트 주소의 이미지 문법은 그림으로 그리지 않는다", () => {
    render(<RichBody blocks={parseBody("![x](https://evil.example/a.png)")} promptLabel="프롬프트" />);
    expect(screen.queryByRole("img")).toBeNull();
  });
});

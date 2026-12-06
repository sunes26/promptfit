import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Button } from "./Button";

describe("Button", () => {
  afterEach(cleanup);

  it("renders a button element by default", () => {
    render(<Button>확인</Button>);
    const el = screen.getByRole("button", { name: "확인" });
    expect(el.tagName).toBe("BUTTON");
    expect(el).toHaveAttribute("type", "button");
  });

  it("renders a link when href is given", () => {
    render(<Button href="/login">로그인</Button>);
    expect(screen.getByRole("link", { name: "로그인" })).toHaveAttribute("href", "/login");
  });

  it("disables the button", () => {
    render(<Button disabled>저장</Button>);
    expect(screen.getByRole("button", { name: "저장" })).toBeDisabled();
  });

  it("marks a disabled link with aria-disabled", () => {
    render(
      <Button href="/x" disabled>
        이동
      </Button>,
    );
    expect(screen.getByRole("link", { name: "이동" })).toHaveAttribute("aria-disabled", "true");
  });

  it("uses taller size for lg", () => {
    render(<Button size="lg">크게</Button>);
    expect(screen.getByRole("button", { name: "크게" }).className).toContain("min-h-13");
  });

  it("white variant uses a white fill with accent-strong text (blue banners)", () => {
    render(
      <Button href="/courses" variant="white">
        코스 보러 가기
      </Button>,
    );
    const el = screen.getByRole("link", { name: "코스 보러 가기" });
    expect(el.className).toContain("bg-bg-card");
    expect(el.className).toContain("text-accent-strong");
  });

  it("teal variant uses teal-strong with white text", () => {
    render(<Button variant="teal">요청</Button>);
    const el = screen.getByRole("button", { name: "요청" });
    expect(el.className).toContain("bg-teal-strong");
    expect(el.className).toContain("text-text-inverse");
  });

  it("disabled overrides the variant colors", () => {
    render(
      <Button variant="teal" disabled>
        꺼짐
      </Button>,
    );
    const el = screen.getByRole("button", { name: "꺼짐" });
    expect(el.className).not.toContain("bg-teal-strong");
    expect(el.className).toContain("bg-bg-surface-2");
  });
});

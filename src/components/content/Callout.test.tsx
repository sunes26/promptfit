import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Callout } from "./Callout";

afterEach(cleanup);

describe("Callout", () => {
  it("info callout is labelled 알아두기", () => {
    render(<Callout>본문</Callout>);
    expect(screen.getByRole("complementary", { name: "알아두기" })).toHaveTextContent("본문");
  });

  it("warning callout shows the 주의 label on the warning-weak background without a border", () => {
    render(<Callout type="warning">조심</Callout>);
    const box = screen.getByRole("complementary", { name: "주의" });
    expect(box.className).toContain("bg-warning-weak");
    expect(box.className).not.toContain("border");
    expect(screen.getByText("주의").className).toContain("text-warning-strong");
  });
});

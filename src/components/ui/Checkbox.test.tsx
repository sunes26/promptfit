import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Checkbox } from "./Checkbox";

afterEach(cleanup);

describe("Checkbox", () => {
  it("비제어: 클릭하면 켜지고 꺼진다", async () => {
    const user = userEvent.setup();
    render(<Checkbox label="약관에 동의해요" />);
    const box = screen.getByRole("checkbox", { name: "약관에 동의해요" });
    expect(box).not.toBeChecked();
    await user.click(box);
    expect(box).toBeChecked();
    await user.click(box);
    expect(box).not.toBeChecked();
  });

  it("라벨 글자를 눌러도 토글된다", async () => {
    const user = userEvent.setup();
    render(<Checkbox label="알림 받기" />);
    await user.click(screen.getByText("알림 받기"));
    expect(screen.getByRole("checkbox")).toBeChecked();
  });

  it("제어: checked와 onChange를 따른다", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    function Controlled() {
      const [checked, setChecked] = useState(false);
      return (
        <Checkbox
          label="제어"
          checked={checked}
          onChange={(e) => {
            onChange(e.target.checked);
            setChecked(e.target.checked);
          }}
        />
      );
    }
    render(<Controlled />);
    await user.click(screen.getByText("제어"));
    expect(onChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("checkbox")).toBeChecked();
  });
});

describe("Checkbox density", () => {
  it("compact는 간격 클래스를 하나만(gap-2) 붙인다", () => {
    render(<Checkbox label="ChatGPT" density="compact" />);
    const label = screen.getByText("ChatGPT").closest("label")!;
    expect(label.className).toContain("gap-2");
    expect(label.className).not.toContain("gap-3");
  });
});

describe("Checkbox 누르는 영역", () => {
  it("input 자체가 44px(size-11)라 보이는 상자(24px)보다 넓게 눌린다", () => {
    render(<Checkbox label="넓은 영역" />);
    const input = screen.getByRole("checkbox");
    expect(input.className).toContain("size-11");
    expect(input.className).toContain("appearance-none");
  });
});


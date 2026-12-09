import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Select, type SelectOption } from "./Select";

const OPTIONS: readonly SelectOption[] = [
  { value: "apple", label: "사과" },
  { value: "banana", label: "바나나", disabled: true },
  { value: "cherry", label: "체리" },
  { value: "durian", label: "두리안" },
];

function setup(props: Partial<React.ComponentProps<typeof Select>> = {}) {
  const user = userEvent.setup();
  const utils = render(<Select label="과일" id="fruit" options={OPTIONS} placeholder="고르세요" {...props} />);
  const trigger = screen.getByRole("combobox", { name: /과일/ });
  return { user, trigger, ...utils };
}

describe("Select", () => {
  describe("열기/닫기와 ARIA", () => {
    it("처음에는 닫혀 있고 combobox 속성을 가진다", () => {
      const { trigger } = setup();
      expect(trigger).toHaveAttribute("aria-haspopup", "listbox");
      expect(trigger).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByRole("listbox")).toBeNull();
    });

    it("클릭하면 열리고 aria-controls가 목록을 가리킨다", async () => {
      const { user, trigger } = setup();
      await user.click(trigger);
      const list = screen.getByRole("listbox");
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      expect(trigger).toHaveAttribute("aria-controls", list.id);
    });

    it("다시 클릭하면 닫힌다", async () => {
      const { user, trigger } = setup();
      await user.click(trigger);
      await user.click(trigger);
      expect(screen.queryByRole("listbox")).toBeNull();
    });

    it("Esc로 닫히고 포커스는 버튼에 남는다", async () => {
      const { user, trigger } = setup();
      await user.click(trigger);
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("listbox")).toBeNull();
      expect(trigger).toHaveFocus();
    });

    it("바깥을 클릭하면 닫힌다", async () => {
      const { user, trigger } = setup();
      await user.click(trigger);
      await user.click(document.body);
      expect(screen.queryByRole("listbox")).toBeNull();
    });

    it("Tab으로 포커스가 나가면 닫힌다", async () => {
      const { user, trigger } = setup();
      await user.click(trigger);
      await user.tab();
      expect(screen.queryByRole("listbox")).toBeNull();
    });

    it("항목은 role=option이고 선택된 항목만 aria-selected=true", async () => {
      const { user, trigger } = setup({ defaultValue: "cherry" });
      await user.click(trigger);
      const options = screen.getAllByRole("option");
      expect(options).toHaveLength(4);
      expect(options.map((o) => o.getAttribute("aria-selected"))).toEqual(["false", "false", "true", "false"]);
      expect(options[1]).toHaveAttribute("aria-disabled", "true");
    });

    it("열면 선택 항목이 활성(aria-activedescendant)이다", async () => {
      const { user, trigger } = setup({ defaultValue: "cherry" });
      await user.click(trigger);
      const active = screen.getByRole("option", { name: /체리/ });
      expect(trigger).toHaveAttribute("aria-activedescendant", active.id);
    });
  });

  describe("키보드", () => {
    it("ArrowDown으로 열고, 첫 항목이 활성이다", async () => {
      const { user, trigger } = setup();
      trigger.focus();
      await user.keyboard("{ArrowDown}");
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      expect(trigger).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "사과" }).id);
    });

    it.each(["{Enter}", " ", "{ArrowUp}"])("%j 키로 열린다", async (key) => {
      const { user, trigger } = setup();
      trigger.focus();
      await user.keyboard(key);
      expect(trigger).toHaveAttribute("aria-expanded", "true");
    });

    it("방향키는 disabled 항목을 건너뛴다", async () => {
      const { user, trigger } = setup();
      trigger.focus();
      await user.keyboard("{ArrowDown}{ArrowDown}");
      expect(trigger).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "체리" }).id);
      await user.keyboard("{ArrowUp}");
      expect(trigger).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "사과" }).id);
    });

    it("Home/End는 처음/마지막 활성 항목으로 이동한다", async () => {
      const { user, trigger } = setup();
      trigger.focus();
      await user.keyboard("{ArrowDown}{End}");
      expect(trigger).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "두리안" }).id);
      await user.keyboard("{Home}");
      expect(trigger).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "사과" }).id);
    });

    it("Enter로 활성 항목을 선택하고 닫는다", async () => {
      const onValueChange = vi.fn();
      const { user, trigger } = setup({ onValueChange });
      trigger.focus();
      await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
      expect(onValueChange).toHaveBeenCalledWith("cherry");
      expect(screen.queryByRole("listbox")).toBeNull();
      expect(trigger).toHaveTextContent("체리");
    });

    it("typeahead: 글자를 치면 label이 일치하는 항목으로 이동한다", async () => {
      const { user, trigger } = setup();
      trigger.focus();
      await user.keyboard("{ArrowDown}");
      await user.keyboard("두");
      expect(trigger).toHaveAttribute("aria-activedescendant", screen.getByRole("option", { name: "두리안" }).id);
    });
  });

  describe("선택과 표시", () => {
    it("값이 없으면 placeholder를 보여 준다", () => {
      const { trigger } = setup();
      expect(trigger).toHaveTextContent("고르세요");
    });

    it("항목을 클릭하면 onValueChange가 호출되고 label이 표시된다", async () => {
      const onValueChange = vi.fn();
      const { user, trigger } = setup({ onValueChange });
      await user.click(trigger);
      await user.click(screen.getByRole("option", { name: "두리안" }));
      expect(onValueChange).toHaveBeenCalledWith("durian");
      expect(trigger).toHaveTextContent("두리안");
      expect(screen.queryByRole("listbox")).toBeNull();
    });

    it("disabled 항목은 선택되지 않는다", async () => {
      const onValueChange = vi.fn();
      const { user, trigger } = setup({ onValueChange });
      await user.click(trigger);
      await user.click(screen.getByRole("option", { name: "바나나" }));
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole("listbox")).toBeInTheDocument();
    });

    it("제어 모드: 부모의 value를 따른다", async () => {
      function Controlled() {
        const [value, setValue] = useState("");
        return <Select label="과일" id="fruit" options={OPTIONS} value={value} onValueChange={setValue} />;
      }
      const user = userEvent.setup();
      render(<Controlled />);
      const trigger = screen.getByRole("combobox", { name: /과일/ });
      await user.click(trigger);
      await user.click(screen.getByRole("option", { name: "체리" }));
      expect(trigger).toHaveTextContent("체리");
    });

    it("제어 모드에서 부모가 값을 바꾸지 않으면 표시도 바뀌지 않는다", async () => {
      const { user, trigger } = setup({ value: "apple", onValueChange: vi.fn() });
      await user.click(trigger);
      await user.click(screen.getByRole("option", { name: "체리" }));
      expect(trigger).toHaveTextContent("사과");
    });

    it("비제어 모드: defaultValue를 초기 표시로 쓴다", () => {
      const { trigger } = setup({ defaultValue: "apple" });
      expect(trigger).toHaveTextContent("사과");
    });
  });

  describe("폼 제출", () => {
    it("name이 있으면 hidden input에 선택값이 담긴다", async () => {
      const user = userEvent.setup();
      render(
        <form data-testid="form">
          <Select label="과일" id="fruit" name="fruit" options={OPTIONS} defaultValue="apple" />
        </form>,
      );
      expect(new FormData(screen.getByTestId("form") as HTMLFormElement).get("fruit")).toBe("apple");
      await user.click(screen.getByRole("combobox", { name: /과일/ }));
      await user.click(screen.getByRole("option", { name: "체리" }));
      expect(new FormData(screen.getByTestId("form") as HTMLFormElement).get("fruit")).toBe("cherry");
    });

    it("name이 없으면 hidden input을 만들지 않는다", () => {
      const { container } = setup();
      expect(container.querySelector("input[type=hidden]")).toBeNull();
    });
  });

  describe("라벨/힌트/에러 연결", () => {
    it("힌트와 에러가 aria-describedby로 연결되고 aria-invalid가 켜진다", () => {
      const { trigger } = setup({ hint: "도움말", error: "하나 골라 주세요." });
      const ids = (trigger.getAttribute("aria-describedby") ?? "").split(" ");
      expect(ids).toHaveLength(2);
      expect(document.getElementById(ids[0])).toHaveTextContent("도움말");
      expect(document.getElementById(ids[1])).toHaveTextContent("하나 골라 주세요.");
      expect(trigger).toHaveAttribute("aria-invalid", "true");
    });

    it("required이면 aria-required가 켜진다", () => {
      const { trigger } = setup({ required: true });
      expect(trigger).toHaveAttribute("aria-required", "true");
    });

    it("disabled이면 열리지 않는다", async () => {
      const { user, trigger } = setup({ disabled: true });
      await user.click(trigger);
      expect(screen.queryByRole("listbox")).toBeNull();
    });
  });
});

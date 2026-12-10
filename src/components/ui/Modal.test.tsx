import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Modal } from "./Modal";

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        열기
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="3강 완료">
        <button type="button">다음 강의</button>
      </Modal>
    </>
  );
}

afterEach(cleanup);

describe("Modal", () => {
  it("aria-modal과 제목 연결을 가진다", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "열기" }));
    const dialog = await screen.findByRole("dialog", { name: "3강 완료" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
  });

  it("ESC로 닫히고 열었던 버튼으로 초점이 돌아온다", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "열기" });
    await user.click(opener);
    await screen.findByRole("dialog");
    expect(opener).not.toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(opener).toHaveFocus();
  });

  it("배경을 누르면 닫힌다", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "열기" }));
    await screen.findByRole("dialog");
    await user.click(screen.getByTestId("overlay-backdrop"));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("본문이 제목을 그리면(titleId) 빈 머리줄 없이 닫기 버튼만 위에 띄운다", () => {
    render(
      <Modal open onClose={() => {}} titleId="confirm-title" size="compact">
        <h2 id="confirm-title">이 글을 삭제할까요?</h2>
      </Modal>,
    );
    const dialog = screen.getByRole("dialog", { name: "이 글을 삭제할까요?" });
    const close = screen.getByRole("button", { name: "닫기" });
    expect(close).toHaveClass("absolute");
    expect(close.parentElement).toBe(dialog);
    expect(dialog).toHaveClass("p-6");
  });

  it("Tab이 모달 안에서만 돈다", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "열기" }));
    const dialog = await screen.findByRole("dialog");
    for (let i = 0; i < 4; i += 1) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
  });
});

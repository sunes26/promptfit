import { useState } from "react";
import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Drawer } from "./Drawer";

function Harness({ dim }: { dim: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        열기
      </button>
      <Drawer open={open} onClose={() => setOpen(false)} title="상세" dim={dim} headerLabel="스킬">
        <p>내용</p>
      </Drawer>
    </>
  );
}

describe("Drawer focus", () => {
  it.each([
    ["modal", true],
    ["non-modal", false],
  ])("returns focus to the opener after closing (%s)", async (_label, dim) => {
    const user = userEvent.setup();
    render(<Harness dim={dim} />);
    const opener = screen.getByRole("button", { name: "열기" });
    await user.click(opener);
    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(opener).not.toHaveFocus());
    expect(dialog.contains(document.activeElement)).toBe(true);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(opener).toHaveFocus();
  });
});

describe("Drawer resetKey", () => {
  function Scrolling({ resetKey }: { resetKey: string }) {
    return (
      <Drawer open onClose={() => undefined} title="상세" headerLabel="스킬" resetKey={resetKey}>
        <p>내용</p>
      </Drawer>
    );
  }

  it("scrolls the content back to the top when the key changes", async () => {
    const { rerender } = render(<Scrolling resetKey="a" />);
    const scroller = (await screen.findByText("내용")).parentElement as HTMLElement;
    scroller.scrollTop = 240;
    rerender(<Scrolling resetKey="a" />);
    expect(scroller.scrollTop).toBe(240);
    rerender(<Scrolling resetKey="b" />);
    expect(scroller.scrollTop).toBe(0);
  });

  it("also resets the plain-header layout", async () => {
    function Plain({ resetKey }: { resetKey: string }) {
      return (
        <Drawer open onClose={() => undefined} title="상세" resetKey={resetKey}>
          <p>내용</p>
        </Drawer>
      );
    }
    const { rerender } = render(<Plain resetKey="a" />);
    const scroller = (await screen.findByText("내용")).parentElement as HTMLElement;
    scroller.scrollTop = 100;
    rerender(<Plain resetKey="b" />);
    expect(scroller.scrollTop).toBe(0);
  });
});

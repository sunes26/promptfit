import { useState } from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRestoreFocus } from "./useRestoreFocus";

function Harness({ removeOpener = false }: { removeOpener?: boolean }) {
  const [open, setOpen] = useState(false);
  const [showOpener, setShowOpener] = useState(true);
  useRestoreFocus(open);
  return (
    <>
      {showOpener ? (
        <button type="button" onClick={() => setOpen(true)}>
          열기
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => {
          if (removeOpener) setShowOpener(false);
          setOpen(false);
        }}
      >
        닫기
      </button>
    </>
  );
}

describe("useRestoreFocus", () => {
  it("returns focus to the element that was focused when open turned true", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "열기" });
    await user.click(opener);
    expect(opener).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "닫기" }));
    expect(opener).toHaveFocus();
  });

  it("does nothing when the opener is gone from the document", async () => {
    const user = userEvent.setup();
    render(<Harness removeOpener />);
    await user.click(screen.getByRole("button", { name: "열기" }));
    const close = screen.getByRole("button", { name: "닫기" });
    await user.click(close);
    expect(screen.queryByRole("button", { name: "열기" })).toBeNull();
    expect(close).toHaveFocus();
  });
});

function TargetHarness({ keepTarget = true }: { keepTarget?: boolean }) {
  const [open, setOpen] = useState(false);
  useRestoreFocus(open, () => document.getElementById("other"));
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        열기
      </button>
      {keepTarget ? (
        <button type="button" id="other">
          다른 카드
        </button>
      ) : null}
      <button type="button" onClick={() => setOpen(false)}>
        닫기
      </button>
    </>
  );
}

describe("useRestoreFocus with a target getter", () => {
  it("focuses the getter's element instead of the recorded opener", async () => {
    const user = userEvent.setup();
    render(<TargetHarness />);
    await user.click(screen.getByRole("button", { name: "열기" }));
    await user.click(screen.getByRole("button", { name: "닫기" }));
    expect(screen.getByRole("button", { name: "다른 카드" })).toHaveFocus();
  });

  it("falls back to the recorded opener when the getter finds nothing", async () => {
    const user = userEvent.setup();
    render(<TargetHarness keepTarget={false} />);
    const opener = screen.getByRole("button", { name: "열기" });
    await user.click(opener);
    await user.click(screen.getByRole("button", { name: "닫기" }));
    expect(opener).toHaveFocus();
  });
});

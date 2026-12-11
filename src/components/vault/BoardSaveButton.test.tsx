import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast";
import { boardSourceRef } from "@/lib/vault/source";
import { vaultStore } from "@/lib/vault/vault-store";
import { BoardSaveButton } from "./BoardSaveButton";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/" }));
vi.mock("@/lib/monitoring", () => ({ reportError: vi.fn() }));
vi.mock("@/app/me/prompts/actions", () => ({
  listVaultAction: vi.fn(),
  createVaultItemAction: vi.fn(),
  updateVaultItemAction: vi.fn(),
  deleteVaultItemAction: vi.fn(),
}));

beforeEach(() => {
  window.localStorage.clear();
  vaultStore.resetForTest();
});
afterEach(cleanup);

describe("BoardSaveButton", () => {
  it("글 번호·제목·주소로 저장한다", async () => {
    render(
      <ToastProvider>
        <BoardSaveButton postId={7} postTitle="회의록 정리" text="  프롬프트 본문  " />
      </ToastProvider>,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "저장" }));
    });
    const [saved] = JSON.parse(window.localStorage.getItem("promptfit:vault:v1") ?? "[]");
    expect(saved).toMatchObject({
      title: "회의록 정리",
      body: "프롬프트 본문",
      sourceType: "board",
      sourceRef: boardSourceRef(7, "프롬프트 본문"),
      sourceHref: "/board/7",
    });
  });

  it("같은 글의 프롬프트 상자 둘을 따로 저장하고 각각 저장됨으로 본다", async () => {
    render(
      <ToastProvider>
        <BoardSaveButton postId={7} postTitle="회의록 정리" text="첫째 프롬프트" />
        <BoardSaveButton postId={7} postTitle="회의록 정리" text="둘째 프롬프트" />
      </ToastProvider>,
    );
    const buttons = screen.getAllByRole("button", { name: "저장" });
    await act(async () => {
      fireEvent.click(buttons[0]!);
    });
    expect(screen.getAllByRole("button", { name: "저장" })).toHaveLength(1);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "저장" }));
    });
    const saved = JSON.parse(window.localStorage.getItem("promptfit:vault:v1") ?? "[]");
    expect(saved).toHaveLength(2);
  });

  it("글이 비면 그리지 않는다", () => {
    const { container } = render(
      <ToastProvider>
        <BoardSaveButton postId={7} postTitle="t" text=" " />
      </ToastProvider>,
    );
    expect(container.querySelector("button")).toBeNull();
  });
});

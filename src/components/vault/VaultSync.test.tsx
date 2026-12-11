import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast";
import { progressStore } from "@/lib/progress";
import { createLocalItem, readLocalItems } from "@/lib/vault/local-store";
import { vaultStore } from "@/lib/vault/vault-store";
import { VaultSync } from "./VaultSync";

let member: { id: string; nickname: string; isStaff: boolean } | null = null;
vi.mock("@/components/layout/AuthSession", () => ({ useAuthSession: () => ({ member, logout: async () => undefined }) }));
vi.mock("@/lib/monitoring", () => ({ reportError: vi.fn() }));
vi.mock("@/app/me/prompts/actions", () => ({
  listVaultAction: vi.fn().mockResolvedValue({ ok: true, data: [] }),
  createVaultItemAction: vi.fn(),
  updateVaultItemAction: vi.fn(),
  deleteVaultItemAction: vi.fn(),
}));
const sync = vi.hoisted(() => ({
  mergeLocalIntoAccount: vi.fn(),
  migrateBookmarksToAccount: vi.fn(),
  migrateBookmarksToLocal: vi.fn(),
}));
vi.mock("@/lib/vault/sync", () => sync);

// 같은 요소를 다시 넘기면 리액트가 다시 그리지 않으므로 매번 새로 만든다.
const tree = () => (
  <ToastProvider>
    <VaultSync />
  </ToastProvider>
);
function mount() {
  return render(tree());
}
const MEMBER = { id: "u1", nickname: "n", isStaff: false };
const MERGE_FLAG = "promptfit:vault:merge-later:u1";
function seedLocal(count: number) {
  for (let i = 0; i < count; i++) {
    createLocalItem({
      title: `t${i}`,
      body: `b${i}`,
      originalBody: null,
      sourceType: "template",
      sourceRef: `p-${i}`,
      sourceHref: null,
      blankValues: {},
    });
  }
}
const dialogTitle = (n: number) => `이 브라우저에 저장된 프롬프트 ${n}개를 내 계정으로 옮길까요?`;
const bookmark = (id: string) => progressStore.toggleBookmark({ type: "prompt", id, href: `/prompts/${id}`, title: id });

beforeEach(() => {
  member = null;
  vaultStore.resetForTest();
  progressStore.reset();
  vi.clearAllMocks();
  sync.mergeLocalIntoAccount.mockResolvedValue({ moved: 0, limited: false, left: 0, failed: false });
  sync.migrateBookmarksToAccount.mockResolvedValue({ moved: 0, limited: false, left: 0, failed: false });
  sync.migrateBookmarksToLocal.mockResolvedValue({ moved: 0, limited: false, left: 0, failed: false });
  document.cookie = "sb-x-auth-token=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  window.localStorage.clear();
  window.sessionStorage.clear();
});
afterEach(cleanup);

describe("VaultSync", () => {
  it("비회원이면 로컬 모드로 두고 합치기는 부르지 않는다", () => {
    mount();
    expect(vaultStore.getSnapshot().userId).toBeNull();
    expect(sync.mergeLocalIntoAccount).not.toHaveBeenCalled();
  });

  it("회원이면 계정 모드로 바꾸고, 로컬 항목이 없으면 묻지도 합치지도 않는다", async () => {
    member = MEMBER;
    mount();
    await act(async () => undefined);
    expect(vaultStore.getSnapshot().userId).toBe("u1");
    expect(sync.mergeLocalIntoAccount).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  describe("로그인 직후 옮기기 확인", () => {
    beforeEach(() => {
      member = MEMBER;
      seedLocal(3);
    });

    it("자동으로 합치지 않고 개수를 넣어 묻는다", async () => {
      mount();
      expect(await screen.findByRole("dialog", { name: dialogTitle(3) })).toBeInTheDocument();
      expect(sync.mergeLocalIntoAccount).not.toHaveBeenCalled();
      expect(screen.getByRole("button", { name: "옮기기" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "이 브라우저에서 지우기" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "나중에" })).toBeInTheDocument();
    });

    it("옮기기를 누르면 합치고 창을 닫는다", async () => {
      mount();
      await userEvent.click(await screen.findByRole("button", { name: "옮기기" }));
      expect(sync.mergeLocalIntoAccount).toHaveBeenCalledTimes(1);
      await act(async () => undefined);
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    it("옮기다 한도에 닿으면 토스트로 알린다", async () => {
      sync.mergeLocalIntoAccount.mockResolvedValue({ moved: 1, limited: true, left: 2, failed: false });
      mount();
      await userEvent.click(await screen.findByRole("button", { name: "옮기기" }));
      expect(await screen.findByText(/넣지 못한 2개는 이 브라우저에 남겨 뒀어요/)).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "보러 가기" })).toHaveAttribute("href", "/me/prompts");
    });

    it("옮기기가 실패하면 토스트로 알린다", async () => {
      sync.mergeLocalIntoAccount.mockResolvedValue({ moved: 0, limited: false, left: 3, failed: true });
      mount();
      await userEvent.click(await screen.findByRole("button", { name: "옮기기" }));
      expect(await screen.findByText("이 브라우저의 프롬프트를 계정으로 옮기지 못했어요. 잠시 뒤 다시 시도해요.")).toBeInTheDocument();
    });

    it("옮기기가 던져도 토스트로 알린다", async () => {
      sync.mergeLocalIntoAccount.mockRejectedValue(new Error("x"));
      mount();
      await userEvent.click(await screen.findByRole("button", { name: "옮기기" }));
      expect(await screen.findByText(/계정으로 옮기지 못했어요/)).toBeInTheDocument();
    });

    it("지우기를 누르면 이 브라우저 항목만 지우고 합치지 않는다", async () => {
      mount();
      await userEvent.click(await screen.findByRole("button", { name: "이 브라우저에서 지우기" }));
      expect(readLocalItems()).toHaveLength(0);
      expect(sync.mergeLocalIntoAccount).not.toHaveBeenCalled();
      expect(await screen.findByText("이 브라우저의 프롬프트를 지웠어요.")).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(vaultStore.getSnapshot().pendingLocal).toBe(0);
    });

    it("나중에를 누르면 항목을 남기고 같은 세션에서는 다시 묻지 않는다", async () => {
      const view = mount();
      await userEvent.click(await screen.findByRole("button", { name: "나중에" }));
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(readLocalItems()).toHaveLength(3);
      expect(sync.mergeLocalIntoAccount).not.toHaveBeenCalled();
      expect(window.sessionStorage.getItem(MERGE_FLAG)).not.toBeNull();
      view.rerender(tree());
      await act(async () => undefined);
      expect(screen.queryByRole("dialog")).toBeNull();
      view.unmount();
      vaultStore.resetForTest();
      mount();
      await act(async () => undefined);
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    it("Esc로 닫는 것도 나중에와 같다", async () => {
      mount();
      await screen.findByRole("dialog");
      await userEvent.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(readLocalItems()).toHaveLength(3);
      expect(window.sessionStorage.getItem(MERGE_FLAG)).not.toBeNull();
    });

    it("창 안으로 초점이 들어온다", async () => {
      mount();
      const dialog = await screen.findByRole("dialog");
      // 창은 열린 뒤 한 박자 늦게 초점을 옮긴다(Modal의 effect). 전체 실행처럼 느릴 때도 기다린다.
      await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    });

    it("로그아웃하면 표시를 지워 다음 로그인에 다시 묻는다", async () => {
      const view = mount();
      await userEvent.click(await screen.findByRole("button", { name: "나중에" }));
      member = null;
      view.rerender(tree());
      await act(async () => undefined);
      expect(window.sessionStorage.getItem(MERGE_FLAG)).toBeNull();
      member = MEMBER;
      view.rerender(tree());
      expect(await screen.findByRole("dialog", { name: dialogTitle(3) })).toBeInTheDocument();
    });
  });

  it("세션 쿠키가 있고 회원을 모르면 보관함을 열지 않고 기다린다", async () => {
    document.cookie = "sb-x-auth-token=abc";
    mount();
    await act(async () => undefined);
    expect(vaultStore.getSnapshot().ready).toBe(false);
    document.cookie = "sb-x-auth-token=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  });

  it("비회원은 프롬프트 북마크를 로컬로 옮긴다(한 번만)", async () => {
    act(() => {
      bookmark("p1");
    });
    const view = mount();
    await act(async () => undefined);
    expect(sync.migrateBookmarksToLocal).toHaveBeenCalledWith(["p1"]);
    view.rerender(
      <ToastProvider>
        <VaultSync />
      </ToastProvider>,
    );
    expect(sync.migrateBookmarksToLocal).toHaveBeenCalledTimes(1);
  });

  it("회원은 프롬프트 북마크를 계정으로 옮긴다", async () => {
    member = { id: "u1", nickname: "n", isStaff: false };
    act(() => {
      bookmark("p1");
    });
    mount();
    await act(async () => undefined);
    expect(sync.migrateBookmarksToAccount).toHaveBeenCalledWith(["p1"]);
    expect(sync.migrateBookmarksToLocal).not.toHaveBeenCalled();
  });

  it("로그인 확인 전(세션 쿠키 있음)에는 비회원 이전을 미룬다", async () => {
    document.cookie = "sb-x-auth-token=abc";
    act(() => {
      bookmark("p1");
    });
    mount();
    await act(async () => undefined);
    expect(sync.migrateBookmarksToLocal).not.toHaveBeenCalled();
    document.cookie = "sb-x-auth-token=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  });

  it("다른 종류 북마크만 있으면 아무것도 하지 않는다", async () => {
    act(() => {
      progressStore.toggleBookmark({ type: "guide", id: "g", href: "/g", title: "g" });
    });
    mount();
    await act(async () => undefined);
    expect(sync.migrateBookmarksToLocal).not.toHaveBeenCalled();
  });

  it("이전 중 한도에 닿으면 안내한다", async () => {
    sync.migrateBookmarksToLocal.mockResolvedValue({ moved: 0, limited: true, left: 0, failed: false });
    act(() => {
      bookmark("p1");
    });
    mount();
    expect(await screen.findByText(/20개까지 저장할 수 있어요/)).toBeInTheDocument();
  });
});

import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast";
import { progressStore } from "@/lib/progress";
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

function mount() {
  return render(
    <ToastProvider>
      <VaultSync />
    </ToastProvider>,
  );
}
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
});
afterEach(cleanup);

describe("VaultSync", () => {
  it("비회원이면 로컬 모드로 두고 합치기는 부르지 않는다", () => {
    mount();
    expect(vaultStore.getSnapshot().userId).toBeNull();
    expect(sync.mergeLocalIntoAccount).not.toHaveBeenCalled();
  });

  it("회원이면 계정 모드로 바꾸고 로컬 항목을 합친다", async () => {
    member = { id: "u1", nickname: "n", isStaff: false };
    mount();
    await act(async () => undefined);
    expect(vaultStore.getSnapshot().userId).toBe("u1");
    expect(sync.mergeLocalIntoAccount).toHaveBeenCalledTimes(1);
  });

  it("합치기가 실패하면 토스트로 알린다", async () => {
    member = { id: "u1", nickname: "n", isStaff: false };
    sync.mergeLocalIntoAccount.mockResolvedValue({ moved: 0, limited: false, left: 1, failed: true });
    mount();
    expect(await screen.findByText("이 브라우저의 프롬프트를 계정으로 옮기지 못했어요. 잠시 뒤 다시 시도해요.")).toBeInTheDocument();
  });

  it("합치기가 던져도 토스트로 알린다", async () => {
    member = { id: "u1", nickname: "n", isStaff: false };
    sync.mergeLocalIntoAccount.mockRejectedValue(new Error("x"));
    mount();
    expect(await screen.findByText(/계정으로 옮기지 못했어요/)).toBeInTheDocument();
  });

  it("세션 쿠키가 있고 회원을 모르면 보관함을 열지 않고 기다린다", async () => {
    document.cookie = "sb-x-auth-token=abc";
    mount();
    await act(async () => undefined);
    expect(vaultStore.getSnapshot().ready).toBe(false);
    document.cookie = "sb-x-auth-token=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  });

  it("한도 때문에 못 넣은 항목이 있으면 토스트로 알린다", async () => {
    member = { id: "u1", nickname: "n", isStaff: false };
    sync.mergeLocalIntoAccount.mockResolvedValue({ moved: 1, limited: true, left: 3, failed: false });
    mount();
    expect(await screen.findByText(/넣지 못한 3개는 이 브라우저에 남겨 뒀어요/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "보러 가기" })).toHaveAttribute("href", "/me/prompts");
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

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast";
import { vaultStore } from "@/lib/vault/vault-store";
import type { VaultCreateInput } from "@/lib/vault/types";
import { GUEST_FIRST_DETAIL, GUEST_NOTICE_KEY, SaveToVaultButton } from "./SaveToVaultButton";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/" }));
vi.mock("@/lib/monitoring", () => ({ reportError: vi.fn() }));
vi.mock("@/app/me/prompts/actions", () => ({
  listVaultAction: vi.fn(),
  createVaultItemAction: vi.fn(),
  updateVaultItemAction: vi.fn(),
  deleteVaultItemAction: vi.fn(),
}));

const input = (): VaultCreateInput => ({
  title: "사과 메일",
  body: "본문",
  originalBody: "본문",
  sourceType: "template",
  sourceRef: "p-1",
  sourceHref: "/prompts/apology",
  blankValues: {},
});

function setup(props: Partial<React.ComponentProps<typeof SaveToVaultButton>> = {}) {
  return render(
    <ToastProvider>
      <SaveToVaultButton input={input} surface="light" {...props} />
    </ToastProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  vaultStore.resetForTest();
  push.mockReset();
});
afterEach(cleanup);

describe("SaveToVaultButton(비회원)", () => {
  it("처음에는 저장 상태로 그리고 긴 라벨을 쓴다", async () => {
    setup();
    expect(await screen.findByRole("button", { name: "보관함에 저장" })).toHaveAttribute("data-saved", "false");
  });

  it("짧은 라벨과 아이콘 전용", () => {
    setup({ label: "short" });
    expect(screen.getByRole("button", { name: "저장" })).toBeInTheDocument();
    cleanup();
    setup({ iconOnly: true });
    expect(screen.getByRole("button", { name: "보관함에 저장" }).querySelector("span")?.className).toContain("sr-only");
  });

  it("누르면 저장하고 토스트에 보러 가기와 첫 저장 안내를 보인다", async () => {
    setup();
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    expect(await screen.findByText("이 브라우저에 저장했어요")).toBeInTheDocument();
    expect(screen.getByText(GUEST_FIRST_DETAIL)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "보러 가기" }).getAttribute("href")).toMatch(/^\/me\/prompts\/.+/);
    expect(screen.getByRole("button")).toHaveTextContent("저장됨");
    expect(window.localStorage.getItem(GUEST_NOTICE_KEY)).toBe("1");
  });

  it("안내는 첫 저장에만 붙는다", async () => {
    window.localStorage.setItem(GUEST_NOTICE_KEY, "1");
    setup();
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    expect(await screen.findByText("이 브라우저에 저장했어요")).toBeInTheDocument();
    expect(screen.queryByText(GUEST_FIRST_DETAIL)).not.toBeInTheDocument();
  });

  it("저장된 뒤에 누르면 새로 만들지 않고 그 항목으로 이동한다", async () => {
    setup();
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    await waitFor(() => expect(screen.getByRole("button")).toHaveTextContent("저장됨"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    expect(push).toHaveBeenCalledWith(expect.stringMatching(/^\/me\/prompts\/.+/));
    const stored = JSON.parse(window.localStorage.getItem("promptfit:vault:v1") ?? "[]");
    expect(stored).toHaveLength(1);
  });

  it("20개가 차면 한도 안내를 토스트로 띄운다", async () => {
    vaultStore.addLocalMany(Array.from({ length: 20 }, (_, i) => ({ ...input(), sourceRef: `x-${i}` })));
    setup();
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    expect(await screen.findByText(/20개까지 저장할 수 있어요/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "보러 가기" })).toHaveAttribute("href", "/me/prompts");
  });

  it("출처가 없는 입력은 저장됨으로 보지 않는다", async () => {
    setup({ input: () => ({ ...input(), sourceType: "custom", sourceRef: null, sourceHref: null }) });
    expect(await screen.findByRole("button")).toHaveAttribute("data-saved", "false");
  });
});

describe("SaveToVaultButton(회원)", () => {
  it("회원 문구와 서버 결과로 저장됨이 된다", async () => {
    const actions = await import("@/app/me/prompts/actions");
    const now = "2026-12-11T00:00:00Z";
    vi.mocked(actions.listVaultAction).mockResolvedValue({ ok: true, data: [] });
    vi.mocked(actions.createVaultItemAction).mockResolvedValue({
      ok: true,
      data: { item: { ...input(), id: "abc", memo: "", createdAt: now, updatedAt: now }, created: true },
    });
    setup();
    await act(async () => {
      vaultStore.setUser("u1");
    });
    await waitFor(() => expect(screen.getByRole("button")).toBeEnabled());
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    expect(await screen.findByText("보관함에 저장했어요")).toBeInTheDocument();
    expect(screen.queryByText(GUEST_FIRST_DETAIL)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "보러 가기" })).toHaveAttribute("href", "/me/prompts/abc");
  });

  it("서버가 이미 있다고 하면 그 항목으로 이동한다", async () => {
    const actions = await import("@/app/me/prompts/actions");
    const now = "2026-12-11T00:00:00Z";
    vi.mocked(actions.listVaultAction).mockResolvedValue({ ok: true, data: [] });
    vi.mocked(actions.createVaultItemAction).mockResolvedValue({
      ok: true,
      data: { item: { ...input(), id: "zzz", memo: "", createdAt: now, updatedAt: now }, created: false },
    });
    setup();
    await act(async () => {
      vaultStore.setUser("u1");
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    await waitFor(() => expect(push).toHaveBeenCalledWith("/me/prompts/zzz"));
  });

  it("한도 오류는 회원 문구로 알린다", async () => {
    const actions = await import("@/app/me/prompts/actions");
    vi.mocked(actions.listVaultAction).mockResolvedValue({ ok: true, data: [] });
    vi.mocked(actions.createVaultItemAction).mockResolvedValue({ ok: false, code: "limit", message: "x" });
    setup();
    await act(async () => {
      vaultStore.setUser("u1");
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    expect(await screen.findByText(/200개까지 저장할 수 있어요/)).toBeInTheDocument();
  });

  it("그 밖의 오류는 서버 문구를 그대로 알린다", async () => {
    const actions = await import("@/app/me/prompts/actions");
    vi.mocked(actions.listVaultAction).mockResolvedValue({ ok: true, data: [] });
    vi.mocked(actions.createVaultItemAction).mockResolvedValue({ ok: false, code: "failed", message: "저장 실패예요" });
    setup();
    await act(async () => {
      vaultStore.setUser("u1");
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    expect(await screen.findByText("저장 실패예요")).toBeInTheDocument();
  });
});

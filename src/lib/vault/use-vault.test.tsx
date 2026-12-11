import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as actions from "@/app/me/prompts/actions";
import { SESSION_WAIT_MS, vaultStore } from "./vault-store";
import { useVault } from "./use-vault";
import type { VaultCreateInput, VaultItem } from "./types";

vi.mock("@/lib/monitoring", () => ({ reportError: vi.fn() }));
vi.mock("@/app/me/prompts/actions", () => ({
  listVaultAction: vi.fn(),
  createVaultItemAction: vi.fn(),
  updateVaultItemAction: vi.fn(),
  deleteVaultItemAction: vi.fn(),
  importVaultItemsAction: vi.fn(),
  importTemplateBookmarksAction: vi.fn(),
  resolveTemplatesAction: vi.fn(),
}));

const m = vi.mocked(actions);

const item = (id: string, updatedAt: string, over: Partial<VaultItem> = {}): VaultItem => ({
  id,
  title: `제목 ${id}`,
  body: "본문",
  originalBody: null,
  sourceType: "custom",
  sourceRef: null,
  sourceHref: null,
  blankValues: {},
  memo: "",
  createdAt: updatedAt,
  updatedAt,
  ...over,
});

const input: VaultCreateInput = {
  title: "t",
  body: "b",
  originalBody: "b",
  sourceType: "template",
  sourceRef: "p-1",
  sourceHref: "/prompts/a",
  blankValues: {},
};

beforeEach(() => {
  window.localStorage.clear();
  vaultStore.resetForTest();
  vi.clearAllMocks();
});
afterEach(cleanup);

describe("useVault: 비회원", () => {
  it("처음 그린 뒤 이 브라우저 항목을 읽는다", async () => {
    const { result } = renderHook(() => useVault());
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.mode).toBe("guest");
    expect(result.current.items).toEqual([]);
  });

  it("저장하면 목록과 findBySource에 보이고, 고치고 지울 수 있다", async () => {
    const { result } = renderHook(() => useVault());
    await waitFor(() => expect(result.current.ready).toBe(true));
    let id = "";
    await act(async () => {
      const res = await result.current.create(input);
      if (res.ok) id = res.data.item.id;
    });
    expect(result.current.findBySource("template", "p-1")?.id).toBe(id);
    expect(result.current.getById(id)?.title).toBe("t");
    await act(async () => {
      await result.current.update(id, { title: "새 제목" });
    });
    expect(result.current.getById(id)?.title).toBe("새 제목");
    await act(async () => {
      await result.current.remove(id);
    });
    expect(result.current.items).toHaveLength(0);
    expect(result.current.findBySource("template", "p-1")).toBeNull();
    expect(m.createVaultItemAction).not.toHaveBeenCalled();
  });

  it("두 곳에서 같은 저장소를 본다", async () => {
    const a = renderHook(() => useVault());
    const b = renderHook(() => useVault());
    await waitFor(() => expect(a.result.current.ready).toBe(true));
    await act(async () => {
      await a.result.current.create(input);
    });
    expect(b.result.current.items).toHaveLength(1);
  });

  it("다른 탭에서 바뀌면(storage 이벤트) 다시 읽는다", async () => {
    const { result } = renderHook(() => useVault());
    await waitFor(() => expect(result.current.ready).toBe(true));
    const other = renderHook(() => useVault());
    await act(async () => {
      await other.result.current.create(input);
    });
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: "promptfit:vault:v1" }));
    });
    expect(result.current.items).toHaveLength(1);
  });

  it("비회원 목록으로 북마크 이전 항목을 한꺼번에 넣는다", async () => {
    const { result } = renderHook(() => useVault());
    await waitFor(() => expect(result.current.ready).toBe(true));
    act(() => {
      expect(vaultStore.addLocalMany([input, { ...input, sourceRef: "p-2" }, input])).toEqual({ added: 2, limited: false, failed: false, present: [true, true, true] });
    });
    expect(result.current.items).toHaveLength(2);
  });

  it("한도에 닿으면 멈추고 limited를 돌려준다", async () => {
    renderHook(() => useVault());
    const many = Array.from({ length: 22 }, (_, i) => ({ ...input, sourceRef: `p-${i}` }));
    const out = vaultStore.addLocalMany(many);
    expect(out).toMatchObject({ added: 20, limited: true, failed: false });
    expect(out.present.filter(Boolean)).toHaveLength(20);
    expect(out.present[20]).toBe(false);
  });
});

describe("useVault: 세션 쿠키 확인 중", () => {
  const clearCookie = () => {
    document.cookie = "sb-x-auth-token=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  };
  afterEach(() => {
    vi.useRealTimers();
    clearCookie();
  });

  it("세션 쿠키가 있고 회원을 아직 모르면 비회원으로 열지 않고 기다린다", async () => {
    document.cookie = "sb-x-auth-token=abc";
    const { result } = renderHook(() => useVault());
    await act(async () => undefined);
    expect(result.current.ready).toBe(false);
    expect(result.current.items).toEqual([]);
  });

  it("회원이 정해지면 그때 계정 목록을 연다", async () => {
    document.cookie = "sb-x-auth-token=abc";
    m.listVaultAction.mockResolvedValue({ ok: true, data: [item("a", "2026-12-01T00:00:00Z")] });
    const { result } = renderHook(() => useVault());
    await act(async () => undefined);
    act(() => vaultStore.setUser("u1"));
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.mode).toBe("member");
    expect(result.current.items).toHaveLength(1);
  });

  it("세션이 없다고 정해지면(setUser(null)) 비회원으로 연다", async () => {
    document.cookie = "sb-x-auth-token=abc";
    const { result } = renderHook(() => useVault());
    await act(async () => undefined);
    act(() => vaultStore.setUser(null));
    expect(result.current.ready).toBe(true);
    expect(result.current.mode).toBe("guest");
  });

  it("끝내 회원이 안 나오면(만료된 쿠키) 일정 시간 뒤 비회원으로 연다", async () => {
    vi.useFakeTimers();
    document.cookie = "sb-x-auth-token=abc";
    const { result } = renderHook(() => useVault());
    expect(result.current.ready).toBe(false);
    act(() => {
      vi.advanceTimersByTime(SESSION_WAIT_MS + 10);
    });
    expect(result.current.ready).toBe(true);
    expect(result.current.mode).toBe("guest");
  });
});

describe("useVault: 이 브라우저에 남은 항목", () => {
  it("회원이면 남은 수를 알리고, 비회원은 0이다", async () => {
    m.listVaultAction.mockResolvedValue({ ok: true, data: [] });
    const { result } = renderHook(() => useVault());
    await waitFor(() => expect(result.current.ready).toBe(true));
    await act(async () => {
      await result.current.create(input);
    });
    expect(result.current.pendingLocal).toBe(0);
    act(() => vaultStore.setUser("u1"));
    await waitFor(() => expect(result.current.ready).toBe(true));
    act(() => vaultStore.refreshPending());
    expect(result.current.pendingLocal).toBe(1);
    act(() => vaultStore.setUser(null));
    expect(result.current.pendingLocal).toBe(0);
  });

  it("retryMerge가 합치기를 다시 하고 목록을 새로 받는다", async () => {
    m.listVaultAction.mockResolvedValue({ ok: true, data: [] });
    const { result } = renderHook(() => useVault());
    await waitFor(() => expect(result.current.ready).toBe(true));
    await act(async () => {
      await result.current.create(input);
    });
    act(() => vaultStore.setUser("u1"));
    await waitFor(() => expect(result.current.ready).toBe(true));
    act(() => vaultStore.refreshPending());
    expect(result.current.pendingLocal).toBe(1);
    m.importVaultItemsAction.mockResolvedValue({ ok: true, data: { imported: 1, skipped: 0, limited: false, processed: 1, failed: false } });
    m.listVaultAction.mockClear();
    await act(async () => {
      await result.current.retryMerge();
    });
    expect(m.importVaultItemsAction).toHaveBeenCalledTimes(1);
    expect(m.listVaultAction).toHaveBeenCalled();
    expect(result.current.pendingLocal).toBe(0);
  });
});

describe("useVault: 회원", () => {
  it("로그인하면 서버에서 받아 오고 updatedAt 내림차순으로 둔다", async () => {
    m.listVaultAction.mockResolvedValue({ ok: true, data: [item("a", "2026-12-01T00:00:00Z"), item("b", "2026-12-05T00:00:00Z")] });
    const { result } = renderHook(() => useVault());
    act(() => vaultStore.setUser("u1"));
    expect(result.current.ready).toBe(false);
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.mode).toBe("member");
    expect(result.current.items.map((i) => i.id)).toEqual(["b", "a"]);
  });

  it("불러오기에 실패하면 오류 문구를 둔다", async () => {
    m.listVaultAction.mockResolvedValue({ ok: false, code: "unavailable", message: "안 돼요" });
    const { result } = renderHook(() => useVault());
    act(() => vaultStore.setUser("u1"));
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.error).toBe("안 돼요");
  });

  it("액션이 던져도 failed 결과로 돌려준다", async () => {
    m.listVaultAction.mockResolvedValue({ ok: true, data: [] });
    m.createVaultItemAction.mockRejectedValue(new Error("network"));
    const { result } = renderHook(() => useVault());
    act(() => vaultStore.setUser("u1"));
    await waitFor(() => expect(result.current.ready).toBe(true));
    let res: Awaited<ReturnType<typeof result.current.create>> | undefined;
    await act(async () => {
      res = await result.current.create(input);
    });
    expect(res?.ok).toBe(false);
    expect(res && !res.ok && res.code).toBe("failed");
  });

  it("저장·수정·삭제 결과로 저장소를 갱신한다", async () => {
    m.listVaultAction.mockResolvedValue({ ok: true, data: [item("a", "2026-12-01T00:00:00Z")] });
    const created = item("c", "2026-12-10T00:00:00Z", { sourceType: "template", sourceRef: "p-1" });
    m.createVaultItemAction.mockResolvedValue({ ok: true, data: { item: created, created: true } });
    m.updateVaultItemAction.mockResolvedValue({ ok: true, data: { ...created, title: "고침", updatedAt: "2026-12-11T00:00:00Z" } });
    m.deleteVaultItemAction.mockResolvedValue({ ok: true, data: null });
    const { result } = renderHook(() => useVault());
    act(() => vaultStore.setUser("u1"));
    await waitFor(() => expect(result.current.ready).toBe(true));

    await act(async () => {
      await result.current.create(input);
    });
    expect(result.current.items.map((i) => i.id)).toEqual(["c", "a"]);
    expect(result.current.findBySource("template", "p-1")?.id).toBe("c");

    await act(async () => {
      await result.current.update("c", { title: "고침" });
    });
    expect(m.updateVaultItemAction).toHaveBeenCalledWith({ id: "c", title: "고침" });
    expect(result.current.getById("c")?.title).toBe("고침");

    await act(async () => {
      await result.current.remove("c");
    });
    expect(result.current.items.map((i) => i.id)).toEqual(["a"]);
  });

  it("실패한 저장은 목록을 바꾸지 않는다", async () => {
    m.listVaultAction.mockResolvedValue({ ok: true, data: [] });
    m.createVaultItemAction.mockResolvedValue({ ok: false, code: "limit", message: "가득" });
    const { result } = renderHook(() => useVault());
    act(() => vaultStore.setUser("u1"));
    await waitFor(() => expect(result.current.ready).toBe(true));
    await act(async () => {
      await result.current.create(input);
    });
    expect(result.current.items).toEqual([]);
  });

  it("로그인이 바뀌는 사이 늦게 온 응답은 버린다", async () => {
    let resolveFirst: (v: Awaited<ReturnType<typeof actions.listVaultAction>>) => void = () => undefined;
    m.listVaultAction
      .mockImplementationOnce(() => new Promise((r) => { resolveFirst = r; }))
      .mockResolvedValueOnce({ ok: true, data: [item("z", "2026-12-02T00:00:00Z")] });
    const { result } = renderHook(() => useVault());
    act(() => vaultStore.setUser("u1"));
    act(() => vaultStore.setUser("u2"));
    await waitFor(() => expect(result.current.ready).toBe(true));
    await act(async () => {
      resolveFirst({ ok: true, data: [item("old", "2026-12-01T00:00:00Z")] });
    });
    expect(result.current.items.map((i) => i.id)).toEqual(["z"]);
  });

  it("저장·수정·삭제 응답이 로그인이 바뀐 뒤에 오면 새 목록을 건드리지 않는다", async () => {
    m.listVaultAction.mockResolvedValue({ ok: true, data: [item("n", "2026-12-02T00:00:00Z")] });
    let resolveCreate: (v: Awaited<ReturnType<typeof actions.createVaultItemAction>>) => void = () => undefined;
    m.createVaultItemAction.mockImplementation(() => new Promise((r) => { resolveCreate = r; }));
    const { result } = renderHook(() => useVault());
    act(() => vaultStore.setUser("u1"));
    await waitFor(() => expect(result.current.ready).toBe(true));
    let pending: Promise<unknown> = Promise.resolve();
    act(() => {
      pending = result.current.create(input);
    });
    act(() => vaultStore.setUser("u2"));
    await waitFor(() => expect(result.current.ready).toBe(true));
    await act(async () => {
      resolveCreate({ ok: true, data: { item: item("old", "2026-12-09T00:00:00Z"), created: true } });
      await pending;
    });
    expect(result.current.items.map((i) => i.id)).toEqual(["n"]);
  });

  it("로그아웃하면 이 브라우저 항목으로 돌아간다", async () => {
    m.listVaultAction.mockResolvedValue({ ok: true, data: [item("a", "2026-12-01T00:00:00Z")] });
    const { result } = renderHook(() => useVault());
    act(() => vaultStore.setUser("u1"));
    await waitFor(() => expect(result.current.items).toHaveLength(1));
    act(() => vaultStore.setUser(null));
    expect(result.current.mode).toBe("guest");
    expect(result.current.items).toEqual([]);
    expect(result.current.ready).toBe(true);
  });

  it("refresh로 다시 받아 온다", async () => {
    m.listVaultAction.mockResolvedValue({ ok: true, data: [] });
    const { result } = renderHook(() => useVault());
    act(() => vaultStore.setUser("u1"));
    await waitFor(() => expect(result.current.ready).toBe(true));
    m.listVaultAction.mockResolvedValue({ ok: true, data: [item("n", "2026-12-03T00:00:00Z")] });
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.items).toHaveLength(1);
  });
});

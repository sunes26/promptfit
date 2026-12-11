import { beforeEach, describe, expect, it, vi } from "vitest";
import * as actions from "@/app/me/prompts/actions";
import { createLocalItem, readLocalItems } from "./local-store";
import { mergeLocalIntoAccount, migrateBookmarksToAccount, migrateBookmarksToLocal } from "./sync";
import type { VaultCreateInput } from "./types";
import { vaultStore } from "./vault-store";
import { progressStore } from "@/lib/progress/store";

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

const summary = (over: Partial<{ imported: number; skipped: number; limited: boolean; processed: number; failed: boolean }> = {}) => {
  const base = { imported: 0, skipped: 0, limited: false, failed: false, ...over };
  return { ok: true as const, data: { processed: base.imported + base.skipped, ...base } };
};
const input = (ref: string, over: Partial<VaultCreateInput> = {}): VaultCreateInput => ({
  title: ref,
  body: "본문",
  originalBody: "본문",
  sourceType: "template",
  sourceRef: ref,
  sourceHref: `/prompts/${ref}`,
  blankValues: {},
  ...over,
});
const bookmark = (id: string) => progressStore.toggleBookmark({ type: "prompt", id, href: `/prompts/${id}`, title: id });
const ids = () => progressStore.getSnapshot().bookmarks.map((b) => b.id).sort();

beforeEach(() => {
  window.localStorage.clear();
  vaultStore.resetForTest();
  progressStore.reset();
  vi.clearAllMocks();
  m.listVaultAction.mockResolvedValue({ ok: true, data: [] });
});

describe("mergeLocalIntoAccount", () => {
  const NONE = { moved: 0, limited: false, left: 0, failed: false };

  it("항목이 없으면 서버를 부르지 않는다", async () => {
    expect(await mergeLocalIntoAccount()).toEqual(NONE);
    expect(m.importVaultItemsAction).not.toHaveBeenCalled();
  });

  it("성공하면 처리한 로컬 사본을 비운다", async () => {
    createLocalItem(input("a"));
    createLocalItem(input("b"));
    m.importVaultItemsAction.mockResolvedValue(summary({ imported: 1, skipped: 1 }));
    const out = await mergeLocalIntoAccount();
    expect(out.moved).toBe(1);
    expect(readLocalItems()).toEqual([]);
    const sent = m.importVaultItemsAction.mock.calls[0]?.[0] as VaultCreateInput[];
    expect(sent).toHaveLength(2);
    expect(sent[0]).not.toHaveProperty("id");
  });

  it("오래된 것부터 보낸다", async () => {
    const at = (ref: string, updatedAt: string) => {
      const created = createLocalItem(input(ref));
      if (!created.ok) throw new Error("setup");
      const all = readLocalItems().map((i) => (i.id === created.data.item.id ? { ...i, updatedAt } : i));
      window.localStorage.setItem("promptfit:vault:v1", JSON.stringify(all));
    };
    at("mid", "2026-12-02T00:00:00.000Z");
    at("new", "2026-12-03T00:00:00.000Z");
    at("old", "2026-12-01T00:00:00.000Z");
    m.importVaultItemsAction.mockResolvedValue(summary({ imported: 3 }));
    await mergeLocalIntoAccount();
    const sent = m.importVaultItemsAction.mock.calls[0]?.[0] as VaultCreateInput[];
    expect(sent.map((i) => i.sourceRef)).toEqual(["old", "mid", "new"]);
  });

  it("보내기 전에 서버 규칙에 맞게 고치고, 보낼 수 없는 것은 로컬에 남긴다", async () => {
    createLocalItem(input("ok"));
    createLocalItem(input("blank", { title: "  ", body: "첫 줄\n둘째 줄" }));
    createLocalItem(input("empty", { body: "   " }));
    m.importVaultItemsAction.mockImplementation(async (items) => summary({ imported: (items as unknown[]).length }));
    const out = await mergeLocalIntoAccount();
    const sent = m.importVaultItemsAction.mock.calls[0]?.[0] as VaultCreateInput[];
    expect(sent).toHaveLength(2);
    expect(sent.find((i) => i.sourceRef === "blank")).toMatchObject({ title: "첫 줄" });
    expect(out.moved).toBe(2);
    expect(readLocalItems().map((i) => i.sourceRef)).toEqual(["empty"]);
  });

  it("한도에 닿으면 처리한 만큼만 지우고 나머지를 남긴다", async () => {
    createLocalItem(input("a"));
    createLocalItem(input("b"));
    createLocalItem(input("c"));
    m.importVaultItemsAction.mockResolvedValue(summary({ imported: 1, limited: true }));
    const out = await mergeLocalIntoAccount();
    expect(out).toMatchObject({ moved: 1, limited: true, left: 2 });
    expect(readLocalItems()).toHaveLength(2);
  });

  it("서버가 중간에 오류로 멈추면 처리한 만큼만 지워 다시 해도 중복되지 않는다", async () => {
    createLocalItem(input("a", { sourceType: "custom", sourceRef: null }));
    createLocalItem(input("b", { sourceType: "custom", sourceRef: null }));
    createLocalItem(input("c", { sourceType: "custom", sourceRef: null }));
    const before = readLocalItems().length;
    m.importVaultItemsAction.mockResolvedValue(summary({ imported: 1, skipped: 1, failed: true }));
    const out = await mergeLocalIntoAccount();
    expect(out).toMatchObject({ moved: 1, failed: true, limited: false, left: before - 2 });
    expect(readLocalItems()).toHaveLength(1);
  });

  it("서버가 실패하거나 던지면 로컬을 그대로 두고 failed로 알린다", async () => {
    createLocalItem(input("a"));
    m.importVaultItemsAction.mockResolvedValueOnce({ ok: false, code: "failed", message: "x" });
    expect(await mergeLocalIntoAccount()).toMatchObject({ failed: true, moved: 0 });
    m.importVaultItemsAction.mockRejectedValueOnce(new Error("net"));
    expect(await mergeLocalIntoAccount()).toMatchObject({ failed: true, moved: 0 });
    expect(readLocalItems()).toHaveLength(1);
  });

  it("회원이면 끝난 뒤 남은 수를 알린다", async () => {
    createLocalItem(input("a"));
    vaultStore.setUser("u1");
    expect(vaultStore.getSnapshot().pendingLocal).toBe(0);
    m.importVaultItemsAction.mockResolvedValueOnce({ ok: false, code: "failed", message: "x" });
    await mergeLocalIntoAccount();
    expect(vaultStore.getSnapshot().pendingLocal).toBe(1);
    m.importVaultItemsAction.mockResolvedValueOnce(summary({ imported: 1 }));
    await mergeLocalIntoAccount();
    expect(vaultStore.getSnapshot().pendingLocal).toBe(0);
  });

  it("Web Locks가 있으면 같은 이름의 잠금 안에서 합친다", async () => {
    createLocalItem(input("a"));
    const request = vi.fn(async (_name: string, cb: () => Promise<unknown>) => cb());
    Object.defineProperty(navigator, "locks", { value: { request }, configurable: true });
    try {
      m.importVaultItemsAction.mockResolvedValue(summary({ imported: 1 }));
      await mergeLocalIntoAccount();
      expect(request).toHaveBeenCalledWith("promptfit:vault:merge", expect.any(Function));
      expect(readLocalItems()).toEqual([]);
    } finally {
      Reflect.deleteProperty(navigator, "locks");
    }
  });

  it("합치는 중에 또 부르면 건너뛴다", async () => {
    createLocalItem(input("a"));
    let release: () => void = () => undefined;
    m.importVaultItemsAction.mockImplementation(
      () => new Promise((resolve) => { release = () => resolve(summary({ imported: 1 })); }),
    );
    const first = mergeLocalIntoAccount();
    expect(await mergeLocalIntoAccount()).toEqual(NONE);
    await vi.waitFor(() => expect(m.importVaultItemsAction).toHaveBeenCalledTimes(1));
    release();
    await first;
  });
});

describe("프롬프트 북마크 이전", () => {
  it("회원: 서버로 보내고 성공하면 그 북마크만 뺀다", async () => {
    bookmark("p1");
    bookmark("p2");
    progressStore.toggleBookmark({ type: "guide", id: "g1", href: "/g", title: "g" });
    m.importTemplateBookmarksAction.mockResolvedValue({ ok: true, data: { imported: 2, skipped: 0, limited: false, processed: 2, failed: false } });
    vaultStore.setUser("u1");
    m.listVaultAction.mockClear();
    const out = await migrateBookmarksToAccount(["p1", "p2"]);
    expect(out.moved).toBe(2);
    expect(ids()).toEqual(["g1"]);
    expect(m.listVaultAction).toHaveBeenCalled();
  });

  it("회원: 한도에 닿으면 북마크를 남긴다", async () => {
    bookmark("p1");
    m.importTemplateBookmarksAction.mockResolvedValue({ ok: true, data: { imported: 0, skipped: 0, limited: true, processed: 0, failed: false } });
    const out = await migrateBookmarksToAccount(["p1"]);
    expect(out.limited).toBe(true);
    expect(ids()).toEqual(["p1"]);
  });

  it("회원: 실패하면 북마크를 남긴다", async () => {
    bookmark("p1");
    m.importTemplateBookmarksAction.mockResolvedValue({ ok: false, code: "rate_limited", message: "x" });
    await migrateBookmarksToAccount(["p1"]);
    expect(ids()).toEqual(["p1"]);
  });

  it("회원: 중간에 오류로 멈추면 북마크를 남기고 failed", async () => {
    bookmark("p1");
    m.importTemplateBookmarksAction.mockResolvedValue({ ok: true, data: { imported: 1, skipped: 0, limited: false, processed: 1, failed: true } });
    const out = await migrateBookmarksToAccount(["p1"]);
    expect(out).toMatchObject({ moved: 1, failed: true });
    expect(ids()).toEqual(["p1"]);
  });

  it("회원: 200개씩 나눠 보낸다", async () => {
    const many = Array.from({ length: 250 }, (_, i) => `p${i}`);
    m.importTemplateBookmarksAction.mockResolvedValue({ ok: true, data: { imported: 0, skipped: 0, limited: false, processed: 0, failed: false } });
    await migrateBookmarksToAccount(many);
    expect(m.importTemplateBookmarksAction).toHaveBeenCalledTimes(2);
  });

  it("비회원: 템플릿을 받아 로컬에 넣고 북마크를 뺀다", async () => {
    bookmark("p1");
    bookmark("p2");
    m.resolveTemplatesAction.mockResolvedValue({ ok: true, data: [input("p1")] });
    const out = await migrateBookmarksToLocal(["p1", "p2"]);
    expect(out.moved).toBe(1);
    expect(readLocalItems().map((i) => i.sourceRef)).toEqual(["p1"]);
    expect(ids()).toEqual([]);
  });

  it("비회원: 같은 북마크를 다시 이전해도 항목이 늘지 않는다(다시 해도 같음)", async () => {
    m.resolveTemplatesAction.mockResolvedValue({ ok: true, data: [input("p1")] });
    await migrateBookmarksToLocal(["p1"]);
    const again = await migrateBookmarksToLocal(["p1"]);
    expect(again.moved).toBe(0);
    expect(readLocalItems()).toHaveLength(1);
  });

  it("비회원: 20개가 차면 북마크를 남기고 limited", async () => {
    for (let i = 0; i < 20; i += 1) createLocalItem(input(`x${i}`));
    bookmark("p1");
    m.resolveTemplatesAction.mockResolvedValue({ ok: true, data: [input("p1")] });
    const out = await migrateBookmarksToLocal(["p1"]);
    expect(out.limited).toBe(true);
    expect(ids()).toEqual(["p1"]);
  });

  it("비회원: 저장소에 못 쓴 템플릿은 북마크를 남기고 멈춘다", async () => {
    bookmark("p1");
    bookmark("p2");
    bookmark("gone");
    m.resolveTemplatesAction.mockResolvedValue({ ok: true, data: [input("p1"), input("p2")] });
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    try {
      const out = await migrateBookmarksToLocal(["p1", "p2", "gone"]);
      expect(out).toMatchObject({ moved: 0, failed: true });
    } finally {
      setItem.mockRestore();
    }
    // 서버가 못 찾은 id는 더 옮길 게 없어 빼도 되지만, 저장 못 한 것은 남긴다.
    expect(ids()).toEqual(["p1", "p2"]);
    expect(readLocalItems()).toEqual([]);
  });

  it("비회원: 한도에 닿으면 이미 들어간 것의 북마크만 뺀다", async () => {
    for (let i = 0; i < 19; i += 1) createLocalItem(input(`x${i}`));
    bookmark("p1");
    bookmark("p2");
    m.resolveTemplatesAction.mockResolvedValue({ ok: true, data: [input("p1"), input("p2")] });
    const out = await migrateBookmarksToLocal(["p1", "p2"]);
    expect(out.limited).toBe(true);
    expect(ids()).toEqual(["p2"]);
  });

  it("비회원: 서버가 던져도 북마크를 남긴다", async () => {
    bookmark("p1");
    m.resolveTemplatesAction.mockRejectedValue(new Error("net"));
    await migrateBookmarksToLocal(["p1"]);
    expect(ids()).toEqual(["p1"]);
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  LOCAL_VAULT_KEY,
  clearLocalItems,
  createLocalItem,
  parseLocalItem,
  readLocalItems,
  removeLocalItems,
  toCreateInput,
  updateLocalItem,
} from "./local-store";

import { GUEST_LIMIT_MESSAGE, type VaultCreateInput } from "./types";

const U1 = "bc4c5e74-b7a1-4025-b319-5d7eb1c6b9d0";
const U2 = "0f0e1c2d-3b4a-4c5d-8e6f-7a8b9c0d1e2f";

vi.mock("@/lib/monitoring", () => ({ reportError: vi.fn() }));

const input = (over: Partial<VaultCreateInput> = {}): VaultCreateInput => ({
  title: "사과 메일",
  body: "[받는 사람]께 사과해요",
  originalBody: "[받는 사람]께 사과해요",
  sourceType: "template",
  sourceRef: "p-1",
  sourceHref: "/prompts/apology",
  blankValues: { "받는 사람": "김 팀장" },
  ...over,
});

beforeEach(() => {
  window.localStorage.clear();
});

describe("비회원 보관함 저장소", () => {
  it("저장하면 읽을 수 있고 같은 출처는 새로 만들지 않는다", () => {
    const first = createLocalItem(input());
    expect(first.ok && first.data.created).toBe(true);
    const again = createLocalItem(input({ title: "다른 제목" }));
    expect(again.ok && again.data.created).toBe(false);
    expect(readLocalItems()).toHaveLength(1);
    expect(readLocalItems()[0]?.title).toBe("사과 메일");
  });

  it("직접 쓴 항목은 출처가 없어도 여러 개 만든다", () => {
    const c = input({ sourceType: "custom", sourceRef: null, sourceHref: null, originalBody: null });
    createLocalItem(c);
    createLocalItem(c);
    expect(readLocalItems()).toHaveLength(2);
  });

  it("20개를 넘으면 한도 오류를 낸다", () => {
    for (let i = 0; i < 20; i += 1) createLocalItem(input({ sourceRef: `p-${i}` }));
    const res = createLocalItem(input({ sourceRef: "p-x" }));
    expect(res).toEqual({ ok: false, code: "limit", message: GUEST_LIMIT_MESSAGE });
  });

  it("고치면 updatedAt이 바뀌고 최신순으로 정렬된다", async () => {
    const a = createLocalItem(input({ sourceRef: "a" }));
    await new Promise((r) => setTimeout(r, 5));
    createLocalItem(input({ sourceRef: "b" }));
    await new Promise((r) => setTimeout(r, 5));
    if (!a.ok) throw new Error("x");
    const res = updateLocalItem(a.data.item.id, { title: "새 제목", memo: "메모" });
    expect(res.ok && res.data.title).toBe("새 제목");
    expect(readLocalItems()[0]?.id).toBe(a.data.item.id);
    expect(readLocalItems()[0]?.memo).toBe("메모");
  });

  it("없는 항목을 고치면 not_found", () => {
    const res = updateLocalItem("none", { title: "x" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe("not_found");
  });

  it("지우기와 비우기", () => {
    const a = createLocalItem(input({ sourceRef: "a" }));
    createLocalItem(input({ sourceRef: "b" }));
    if (!a.ok) throw new Error("x");
    expect(removeLocalItems([a.data.item.id]).ok).toBe(true);
    expect(readLocalItems()).toHaveLength(1);
    clearLocalItems();
    expect(readLocalItems()).toEqual([]);
  });

  it("형식이 틀린 항목만 버린다", () => {
    const ok = createLocalItem(input());
    if (!ok.ok) throw new Error("x");
    const raw: unknown[] = [JSON.parse(window.localStorage.getItem(LOCAL_VAULT_KEY) ?? "[]")[0], { id: 1 }, "x", null];
    window.localStorage.setItem(LOCAL_VAULT_KEY, JSON.stringify(raw));
    expect(readLocalItems()).toHaveLength(1);
  });

  it("깨진 JSON과 배열이 아닌 값은 빈 목록", () => {
    window.localStorage.setItem(LOCAL_VAULT_KEY, "{oops");
    expect(readLocalItems()).toEqual([]);
    window.localStorage.setItem(LOCAL_VAULT_KEY, "{}");
    expect(readLocalItems()).toEqual([]);
  });

  it("같은 출처가 겹쳐 저장돼 있으면 하나만 읽는다", () => {
    const base = {
      title: "t", body: "b", originalBody: null, sourceType: "template", sourceRef: "p", sourceHref: null,
      blankValues: {}, memo: "", createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z",
    };
    window.localStorage.setItem(LOCAL_VAULT_KEY, JSON.stringify([{ ...base, id: U1 }, { ...base, id: U2 }]));
    expect(readLocalItems()).toHaveLength(1);
  });

  it("항목 검사: 바깥 주소 링크와 알 수 없는 출처는 거절", () => {
    const good = { id: U1, title: "t", body: "b", originalBody: null, sourceType: "custom", sourceRef: null, sourceHref: null, blankValues: { a: 1 }, memo: 3, createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z" };
    expect(parseLocalItem(good)?.blankValues).toEqual({});
    expect(parseLocalItem(good)?.memo).toBe("");
    expect(parseLocalItem({ ...good, sourceHref: "https://evil.example" })).toBeNull();
    expect(parseLocalItem({ ...good, sourceHref: "//evil.example" })).toBeNull();
    expect(parseLocalItem({ ...good, sourceType: "x" })).toBeNull();
    expect(parseLocalItem({ ...good, updatedAt: "nope" })).toBeNull();
  });

  it("항목 검사: 주소를 만들 수 없는 id, 탭이 섞인 링크, 서버 한도를 넘는 값은 거절", () => {
    const good = { id: U1, title: "t", body: "b", originalBody: null, sourceType: "template", sourceRef: "p", sourceHref: "/prompts/p", blankValues: {}, memo: "", createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z" };
    expect(parseLocalItem(good)).not.toBeNull();
    expect(parseLocalItem({ ...good, id: "../settings" })).toBeNull();
    expect(parseLocalItem({ ...good, sourceHref: "/\t/evil.example" })).toBeNull();
    expect(parseLocalItem({ ...good, sourceRef: "x".repeat(201) })).toBeNull();
    expect(parseLocalItem({ ...good, sourceRef: "" })).toBeNull();
    expect(parseLocalItem({ ...good, originalBody: "x".repeat(8001) })).toBeNull();
    expect(parseLocalItem({ ...good, blankValues: { a: "x".repeat(20000) } })?.blankValues).toEqual({});
  });

  it("서버로 보낼 값에서 id와 시각이 빠진다", () => {
    const res = createLocalItem(input());
    if (!res.ok) throw new Error("x");
    const out = toCreateInput(res.data.item);
    expect(out).not.toHaveProperty("id");
    expect(out).not.toHaveProperty("createdAt");
    expect(out.blankValues).toEqual({ "받는 사람": "김 팀장" });
  });
});

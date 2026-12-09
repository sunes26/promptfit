import { afterEach, describe, expect, it, vi } from "vitest";
import { DRAFT_STORAGE_KEY, clearDraft, loadDraft, saveDraft } from "./draft-storage";

const VALUES = { category: "tips", title: "제목", body: "본문 내용" };

afterEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("draft-storage", () => {
  it("저장한 초안을 그대로 불러온다", () => {
    expect(saveDraft(VALUES)).toBe("saved");
    expect(loadDraft()).toEqual(VALUES);
  });

  it("제목·본문이 모두 비면 저장하지 않는다", () => {
    expect(saveDraft({ ...VALUES, title: " ", body: "" })).toBe("empty");
    expect(window.localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
  });

  it("깨진 JSON이나 엉뚱한 형태는 null", () => {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, "{oops");
    expect(loadDraft()).toBeNull();
    window.localStorage.setItem(DRAFT_STORAGE_KEY, "123");
    expect(loadDraft()).toBeNull();
  });

  it("저장 중 예외가 나면 unavailable", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(saveDraft(VALUES)).toBe("unavailable");
  });

  it("구버전 초안에 tool 키가 있어도 무시하고 불러온다", () => {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ ...VALUES, tool: "Claude" }));
    expect(loadDraft()).toEqual(VALUES);
  });

  it("clearDraft는 초안을 지운다", () => {
    saveDraft(VALUES);
    clearDraft();
    expect(loadDraft()).toBeNull();
  });
});

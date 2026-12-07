import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_PREFS, parsePrefs, parsePrefsJson } from "@/lib/prefs/schema";
import { PREFS_STORAGE_KEY, prefsStore } from "@/lib/prefs/store";

describe("parsePrefs (tolerant)", () => {
  it("returns empty prefs for non-object input and never throws", () => {
    for (const bad of [null, undefined, 3, "x", [], true]) {
      expect(parsePrefs(bad)).toEqual(EMPTY_PREFS);
    }
  });

  it("accepts a valid tool with timestamp", () => {
    const at = "2026-12-07T01:02:03.000Z";
    expect(parsePrefs({ version: 1, tool: "claude", toolAt: at })).toEqual({ version: 1, tool: "claude", toolAt: at });
  });

  it("maps legacy 'other' to 'etc'", () => {
    expect(parsePrefs({ tool: "other" }).tool).toBe("etc");
  });

  it("drops unknown or invalid fields but keeps valid siblings", () => {
    const parsed = parsePrefs({
      tool: "gpt5",
      toolAt: "2026-12-07T00:00:00Z",
      audience: "life",
      extra: { a: 1 },
      diagnostic: { at: "not-a-date", startLessonId: "beginner-11" },
    });
    expect(parsed).toEqual({ version: 1, audience: "life" });
  });

  it("drops toolAt when it is not a parseable date or there is no tool", () => {
    expect(parsePrefs({ tool: "gemini", toolAt: "yesterday" })).toEqual({ version: 1, tool: "gemini" });
    expect(parsePrefs({ toolAt: "2026-12-07T00:00:00Z" })).toEqual({ version: 1 });
  });

  it("parses a diagnostic and filters non-string mustSee entries", () => {
    const d = parsePrefs({
      diagnostic: { at: "2026-12-07T00:00:00Z", startLessonId: "beginner-14", mustSee: ["a", 3, "", "b"] },
    }).diagnostic;
    expect(d).toEqual({ at: "2026-12-07T00:00:00Z", startLessonId: "beginner-14", mustSee: ["a", "b"] });
  });

  it("survives broken JSON text", () => {
    expect(parsePrefsJson("{not json")).toEqual(EMPTY_PREFS);
    expect(parsePrefsJson(null)).toEqual(EMPTY_PREFS);
    expect(parsePrefsJson('{"tool":"claude"}').tool).toBe("claude");
  });
});

describe("prefsStore", () => {
  beforeEach(() => {
    window.localStorage.clear();
    prefsStore.invalidate();
  });

  it("starts empty and the server snapshot is the stable empty object", () => {
    expect(prefsStore.getSnapshot()).toEqual(EMPTY_PREFS);
    expect(prefsStore.getServerSnapshot()).toBe(prefsStore.getServerSnapshot());
  });

  it("persists the tool choice with a timestamp under promptfit:prefs:v1", () => {
    prefsStore.setTool("gemini", new Date("2026-12-07T09:00:00.000Z"));
    expect(PREFS_STORAGE_KEY).toBe("promptfit:prefs:v1");
    expect(JSON.parse(window.localStorage.getItem(PREFS_STORAGE_KEY) ?? "null")).toEqual({
      version: 1,
      tool: "gemini",
      toolAt: "2026-12-07T09:00:00.000Z",
    });
    expect(prefsStore.getSnapshot().tool).toBe("gemini");
  });

  it("does not notify or rewrite when the same tool is chosen again", () => {
    prefsStore.setTool("claude", new Date("2026-12-07T09:00:00.000Z"));
    const cb = vi.fn();
    const off = prefsStore.subscribe(cb);
    const before = prefsStore.getSnapshot();
    prefsStore.setTool("claude", new Date("2026-12-08T09:00:00.000Z"));
    expect(cb).not.toHaveBeenCalled();
    expect(prefsStore.getSnapshot()).toBe(before);
    off();
  });

  it("notifies subscribers and produces a new snapshot object (immutable)", () => {
    const cb = vi.fn();
    const off = prefsStore.subscribe(cb);
    const before = prefsStore.getSnapshot();
    prefsStore.setTool("chatgpt");
    expect(cb).toHaveBeenCalledTimes(1);
    expect(prefsStore.getSnapshot()).not.toBe(before);
    expect(before.tool).toBeUndefined();
    off();
  });

  it("reads a pre-existing stored value and ignores garbage", () => {
    window.localStorage.setItem(PREFS_STORAGE_KEY, "garbage");
    prefsStore.invalidate();
    expect(prefsStore.getSnapshot()).toEqual(EMPTY_PREFS);
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ tool: "claude", junk: 1 }));
    prefsStore.invalidate();
    expect(prefsStore.getSnapshot().tool).toBe("claude");
  });

  it("reacts to storage events from other tabs", () => {
    const cb = vi.fn();
    const off = prefsStore.subscribe(cb);
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ tool: "gemini" }));
    window.dispatchEvent(new StorageEvent("storage", { key: PREFS_STORAGE_KEY }));
    expect(prefsStore.getSnapshot().tool).toBe("gemini");
    expect(cb).toHaveBeenCalled();
    off();
  });

  it("keeps working in memory when localStorage.setItem throws", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(() => prefsStore.setTool("claude")).not.toThrow();
    expect(prefsStore.getSnapshot().tool).toBe("claude");
    spy.mockRestore();
  });

  it("reset clears the stored key", () => {
    prefsStore.setTool("claude");
    prefsStore.reset();
    expect(window.localStorage.getItem(PREFS_STORAGE_KEY)).toBeNull();
    expect(prefsStore.getSnapshot()).toEqual(EMPTY_PREFS);
  });
});

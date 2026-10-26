import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const FIXTURE = path.join("tests", "fixtures", "content");

async function loadContentModule() {
  vi.resetModules();
  vi.stubEnv("CONTENT_DIR", FIXTURE);
  return import("@/lib/content");
}

describe("guide loader groups", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("reads the basics folder as the basics group", async () => {
    const { getGuides } = await loadContentModule();
    const basics = getGuides("basics");
    expect(basics.map((g) => g.slug)).toEqual(["sample-basics"]);
    expect(basics[0].group).toBe("basics");
    expect(basics[0].tools).toEqual(["chatgpt", "claude", "gemini"]);
  });

  it("keeps tool folders as their own group", async () => {
    const { getGuides, getGuide } = await loadContentModule();
    expect(getGuides("chatgpt").map((g) => g.slug)).toEqual(["sample-tool"]);
    expect(getGuide("basics", "sample-basics")?.id).toBe("fixture-basics");
    expect(getGuide("chatgpt", "sample-basics")).toBeUndefined();
  });

  it("returns every group when no filter is given", async () => {
    const { getGuides } = await loadContentModule();
    expect(new Set(getGuides().map((g) => g.group))).toEqual(new Set(["basics", "chatgpt"]));
  });
});

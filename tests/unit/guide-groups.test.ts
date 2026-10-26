import { describe, expect, it } from "vitest";
import {
  GUIDE_GROUPS,
  GUIDE_GROUP_DESCRIPTION,
  GUIDE_GROUP_LABEL,
  guideGroupPath,
  guidePath,
  isGuideGroup,
} from "@/lib/content/guide-groups";

describe("guide groups", () => {
  it("lists groups in display order with basics before etc", () => {
    expect(GUIDE_GROUPS).toEqual(["chatgpt", "claude", "gemini", "basics", "etc"]);
  });

  it("has a label and description for every group", () => {
    for (const g of GUIDE_GROUPS) {
      expect(GUIDE_GROUP_LABEL[g].length).toBeGreaterThan(0);
      expect(GUIDE_GROUP_DESCRIPTION[g].length).toBeGreaterThan(10);
    }
    expect(GUIDE_GROUP_LABEL.basics).toBe("AI 기초");
  });

  it.each(["chatgpt", "basics", "etc"])("accepts %s", (v) => {
    expect(isGuideGroup(v)).toBe(true);
  });

  it.each(["work", "", "Basics", "chatgpt/"])("rejects %j", (v) => {
    expect(isGuideGroup(v)).toBe(false);
  });

  it("builds guide and group paths", () => {
    expect(guidePath({ group: "basics", slug: "glossary" })).toBe("/guides/basics/glossary");
    expect(guideGroupPath("claude")).toBe("/guides/claude");
  });
});

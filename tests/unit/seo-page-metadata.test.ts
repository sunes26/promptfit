import { describe, expect, it } from "vitest";
import type { Metadata } from "next";
import { metadata as privacy } from "@/app/privacy/page";
import { metadata as terms } from "@/app/terms/page";
import { metadata as mcp } from "@/app/mcp/page";
import { metadata as skills } from "@/app/skills/page";
import { metadata as courses } from "@/app/courses/page";

function titleOf(m: Metadata): string {
  const t = m.title;
  return typeof t === "string" ? t : "";
}

describe.each([
  ["/privacy", privacy],
  ["/terms", terms],
  ["/mcp", mcp],
  ["/skills", skills],
  ["/courses", courses],
])("%s metadata", (path, m) => {
  it("shares title, description and url across <head>, og and twitter", () => {
    expect(m.openGraph).toMatchObject({ title: titleOf(m), description: m.description, url: path });
    expect(m.twitter).toMatchObject({ title: titleOf(m), description: m.description });
    expect(m.alternates?.canonical).toBe(path);
  });

  it("carries a share image", () => {
    expect((m.openGraph as { images?: unknown[] }).images?.length).toBeGreaterThan(0);
    expect((m.twitter as { images?: unknown[] }).images?.length).toBeGreaterThan(0);
  });
});

describe("list page titles", () => {
  it("uses the collection titles", () => {
    expect(titleOf(mcp)).toBe("MCP 서버 모음");
    expect(titleOf(skills)).toBe("스킬 모음");
  });
});

describe("/courses description", () => {
  it("is 80-120 characters and does not promise levels that are not open", () => {
    const d = String(courses.description);
    expect(d.length).toBeGreaterThanOrEqual(80);
    expect(d.length).toBeLessThanOrEqual(120);
    expect(d).not.toContain("초급에서 고급까지");
    expect(d).toContain("초급");
    // 네 코스가 모두 열려 있다. 닫힌 코스를 준비 중이라고 쓰지 않는다
    expect(d).not.toContain("준비 중");
    expect(d).toContain("전문가");
  });
});

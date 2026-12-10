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
    // 중급·고급은 열려 있다. 아직 닫힌 건 전문가 코스뿐이다(전문가 코스가 열리면 이 문장도 바꾼다)
    expect(d).not.toContain("중급·고급은 준비 중");
    expect(d).toContain("전문가 코스는 준비 중");
  });
});

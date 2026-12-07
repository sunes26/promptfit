import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

/**
 * 숨김(visibility: hidden) 코스 제외 검사.
 * 실제 content/를 임시 폴더에 복사하고, 거기에 강의가 있는 전문가 코스를 만든다.
 * 같은 강의가 숨김일 때는 어디에도 없고, 공개로 바꾸면 나타나는지(대조군)를 함께 본다.
 */

const LESSON_SLUG = "hidden-probe-lesson";
const LESSON = `---
id: expert-probe-01
slug: ${LESSON_SLUG}
title: "숨김 코스 확인용 강의"
description: "숨김 코스의 강의가 새어 나오지 않는지 확인하려고 만든 테스트용 강의예요."
course: expert
order: 1
minutes: 10
tools: [chatgpt]
level: 전문가
lastVerified: 2026-12-07
status: approved
outcomes:
  - 확인
quiz:
  - id: q1
    question: 질문이에요?
    options:
      - { id: a, text: 가 }
      - { id: b, text: 나 }
    answerId: a
    explanation: 가가 정답이에요.
  - id: q2
    question: 두 번째 질문이에요?
    options:
      - { id: a, text: 가 }
      - { id: b, text: 나 }
    answerId: b
    explanation: 나가 정답이에요.
---

<Concept>
숨김확인용단어 개념
</Concept>

<Example>
예시
</Example>

<Practice>
실습
</Practice>
`;

let tmp: string;

/** fs.cpSync는 Windows에서 워커가 비정상 종료되는 일이 있어 직접 복사한다. */
function copyDir(from: string, to: string): void {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, e.name);
    const dst = path.join(to, e.name);
    if (e.isDirectory()) copyDir(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

function writeExpert(patch: Record<string, unknown>) {
  const file = path.join(tmp, "courses", "expert", "course.json");
  const course = JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, unknown>;
  fs.writeFileSync(file, JSON.stringify({ ...course, ...patch }, null, 2));
}

async function loadAll() {
  vi.resetModules();
  vi.stubEnv("CONTENT_DIR", tmp);
  const [{ default: sitemap }, llms, search, content] = await Promise.all([
    import("@/app/sitemap"),
    import("@/app/llms.txt/route"),
    import("@/lib/search/build-index"),
    import("@/lib/content"),
  ]);
  return {
    sitemapUrls: sitemap().map((e) => e.url),
    llmsBody: await llms.GET().text(),
    searchDocs: search.buildSearchDocs(),
    content,
  };
}

beforeAll(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "promptfit-hidden-"));
  copyDir(path.join(process.cwd(), "content"), tmp);
  fs.writeFileSync(path.join(tmp, "courses", "expert", "01-hidden-probe-lesson.mdx"), LESSON);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

afterAll(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});

describe("숨김 코스 제외", () => {
  it("숨김 코스와 그 강의는 사이트맵·llms.txt·검색 색인·코스 목록에 없다", async () => {
    writeExpert({ visibility: "hidden", status: "coming-soon" });
    const { sitemapUrls, llmsBody, searchDocs, content } = await loadAll();

    expect(sitemapUrls.some((u) => u.includes("/courses/expert"))).toBe(false);
    expect(sitemapUrls.some((u) => u.includes(LESSON_SLUG))).toBe(false);
    expect(llmsBody).not.toContain("/courses/expert");
    expect(llmsBody).not.toContain(LESSON_SLUG);
    expect(searchDocs.some((d) => d.url.includes("/courses/expert") || d.id === "expert-probe-01")).toBe(false);
    expect(searchDocs.some((d) => d.text.includes("숨김확인용단어"))).toBe(false);

    expect(content.getVisibleCourses().map((c) => c.slug)).not.toContain("expert");
    expect(content.getCourse("expert")).toBeUndefined();
    expect(content.getLessons("expert")).toEqual([]);
    expect(content.getLessons().some((l) => l.course === "expert")).toBe(false);
  });

  it("대조군: 같은 코스를 공개(open)로 바꾸면 사이트맵·llms.txt·검색에 나타난다", async () => {
    writeExpert({ visibility: "public", status: "open" });
    const { sitemapUrls, llmsBody, searchDocs, content } = await loadAll();

    expect(sitemapUrls.some((u) => u.endsWith("/courses/expert"))).toBe(true);
    expect(sitemapUrls.some((u) => u.endsWith(`/courses/expert/${LESSON_SLUG}`))).toBe(true);
    expect(llmsBody).toContain("/courses/expert");
    expect(searchDocs.some((d) => d.id === "expert-probe-01")).toBe(true);
    expect(content.getCourse("expert")?.level).toBe("전문가");
  });
});

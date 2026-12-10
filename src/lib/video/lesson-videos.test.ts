import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isYoutubeId, LESSON_VIDEOS, lessonVideoId } from "./lesson-videos";

const COURSES_DIR = join(process.cwd(), "content", "courses");

/** content/courses/<코스>/*.mdx 의 frontmatter `slug` 를 모아 `코스/슬러그` 집합으로 만든다. */
function existingLessonKeys(): Set<string> {
  const keys = new Set<string>();
  for (const course of readdirSync(COURSES_DIR, { withFileTypes: true })) {
    if (!course.isDirectory()) continue;
    for (const file of readdirSync(join(COURSES_DIR, course.name))) {
      if (!file.endsWith(".mdx")) continue;
      const text = readFileSync(join(COURSES_DIR, course.name, file), "utf8");
      const slug = /^slug:\s*["']?([\w-]+)["']?\s*$/m.exec(text)?.[1];
      if (slug) keys.add(`${course.name}/${slug}`);
    }
  }
  return keys;
}

describe("LESSON_VIDEOS", () => {
  const entries = Object.entries(LESSON_VIDEOS);

  it("모든 값이 유튜브 영상 ID 형식(11자)이다", () => {
    for (const [key, id] of entries) {
      expect(isYoutubeId(id), `${key} → ${id}`).toBe(true);
    }
  });

  it("모든 키가 실제 강의(코스/슬러그)를 가리킨다", () => {
    const lessons = existingLessonKeys();
    for (const [key] of entries) {
      expect(lessons.has(key), `없는 강의: ${key}`).toBe(true);
    }
  });

  it("같은 영상이 두 강의에 붙어 있지 않다", () => {
    const ids = entries.map(([, id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("새로 붙인 고급 강의도 영상 ID 를 돌려준다", () => {
    expect(lessonVideoId("advanced", "sheets-script-read")).toBe("UQAfK52NhIQ");
    expect(lessonVideoId("advanced", "verify-after-delegating")).toBe("udPbbU9sz5k");
    expect(lessonVideoId("advanced", "folder-delegate")).toBe("3dXV6e9A24k");
    expect(lessonVideoId("advanced", "publish-site")).toBe("m6DtyCXyfBg");
  });

  it("영상이 아직 없는 강의는 null", () => {
    expect(lessonVideoId("advanced", "coding-ai-criteria")).toBeNull();
  });
});

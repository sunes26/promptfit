import { describe, expect, it } from "vitest";
import { listMdx, readContent, readJson } from "@/lib/content/files";
import {
  checkImageAlts,
  checkLessonSections,
  courseSchema,
  guideSchema,
  lessonSchema,
  promptSchema,
} from "@/lib/content/schema";
import { z } from "zod";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import remarkGfm from "remark-gfm";
import { isGuideGroup } from "@/lib/content/guide-groups";

/** @mdx-js/mdx는 @next/mdx 로더가 쓰는 컴파일러다. 직접 의존성이 아니므로 로더 위치에서 찾는다. */
async function loadCompiler(): Promise<(src: string, opts: object) => Promise<unknown>> {
  const fromLoader = createRequire(createRequire(import.meta.url).resolve("@mdx-js/loader"));
  const mod = (await import(pathToFileURL(fromLoader.resolve("@mdx-js/mdx")).href)) as {
    compile: (src: string, opts: object) => Promise<unknown>;
  };
  return mod.compile;
}

/** `pnpm content:validate` — 모든 원고가 규격 v1을 지키는지 검사한다. */

const lessons = listMdx("courses").map((rel) => readContent(rel, lessonSchema));
const guides = listMdx("guides").map((rel) => readContent(rel, guideSchema));
const prompts = listMdx("prompts").map((rel) => readContent(rel, promptSchema));
const courses = readJson("courses/courses.json", z.array(courseSchema));

describe("콘텐츠 규격", () => {
  it("원고가 하나 이상 있다", () => {
    expect(lessons.length).toBeGreaterThan(0);
    expect(guides.length).toBeGreaterThan(0);
    expect(prompts.length).toBeGreaterThan(0);
  });

  it.each(lessons.map((l) => [l.rel, l] as const))("강의 %s: 구획·alt·파일 이름·코스", (_rel, l) => {
    expect(checkLessonSections(l.body)).toEqual([]);
    expect(checkImageAlts(l.body)).toEqual([]);
    const [, course, file] = l.rel.split("/");
    expect(l.meta.course).toBe(course);
    expect(file).toBe(`${String(l.meta.order).padStart(2, "0")}-${l.meta.slug}`);
    expect(courses.some((c) => c.slug === l.meta.course)).toBe(true);
  });

  it.each(guides.map((g) => [g.rel, g] as const))("가이드 %s: alt·묶음 폴더", (_rel, g) => {
    expect(checkImageAlts(g.body)).toEqual([]);
    const folder = g.rel.split("/")[1];
    expect(isGuideGroup(folder)).toBe(true);
    // 도구 폴더의 글은 그 도구를 태그로 가져야 한다. basics 글은 다루는 도구를 자유롭게 적는다.
    if (folder !== "basics") expect(g.meta.tools).toContain(folder);
  });

  it("id와 slug가 겹치지 않는다", () => {
    const ids = [...lessons, ...guides, ...prompts].map((x) => x.meta.id);
    expect(new Set(ids).size).toBe(ids.length);
    const lessonKeys = lessons.map((l) => `${l.meta.course}/${l.meta.slug}`);
    expect(new Set(lessonKeys).size).toBe(lessonKeys.length);
    const promptSlugs = prompts.map((p) => p.meta.slug);
    expect(new Set(promptSlugs).size).toBe(promptSlugs.length);
  });

  it("강의 order가 코스 목차 안에 있다", () => {
    for (const l of lessons) {
      const course = courses.find((c) => c.slug === l.meta.course);
      expect(course?.outline.some((o) => o.order === l.meta.order)).toBe(true);
    }
  });

  it.each([...lessons, ...guides, ...prompts].map((f) => [f.rel, f.body] as const))(
    "MDX %s가 컴파일된다(빌드와 같은 파서)",
    async (_rel, body) => {
      const compile = await loadCompiler();
      await expect(compile(body, { remarkPlugins: [remarkGfm] })).resolves.toBeDefined();
    },
    // 첫 번째 글은 MDX 컴파일러를 처음 불러오느라 병렬 실행 중에 5초를 넘길 수 있다.
    30_000,
  );
});

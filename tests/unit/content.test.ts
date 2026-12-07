import { describe, expect, it } from "vitest";
import { listCourseFiles, listMdx, readContent, readJson } from "@/lib/content/files";
import {
  checkImageAlts,
  courseSchema,
  guideSchema,
  lessonSchema,
  OPTIONAL_ORDER_START,
  promptSchema,
  RESERVED_LESSON_SLUGS,
} from "@/lib/content/schema";
import { checkV2Lesson } from "@/lib/content/v2-checks";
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

/** `pnpm content:validate` — 모든 원고가 규격 v2를 지키는지 검사한다. */

const lessons = listMdx("courses").map((rel) => readContent(rel, lessonSchema));
const guides = listMdx("guides").map((rel) => readContent(rel, guideSchema));
const prompts = listMdx("prompts").map((rel) => readContent(rel, promptSchema));
const courseFiles = listCourseFiles();
const courses = courseFiles.map((rel) => ({ rel, course: readJson(rel, courseSchema) }));
const courseList = courses.map((c) => c.course);

describe("콘텐츠 규격", () => {
  it("원고가 하나 이상 있다", () => {
    expect(lessons.length).toBeGreaterThan(0);
    expect(guides.length).toBeGreaterThan(0);
    expect(prompts.length).toBeGreaterThan(0);
  });

  it.each(lessons.map((l) => [l.rel, l] as const))("강의 %s: 구획·alt·파일 이름·코스", (_rel, l) => {
    expect(checkV2Lesson(l.body, l.meta)).toEqual([]);
    expect(checkImageAlts(l.body)).toEqual([]);
    const [, course, file] = l.rel.split("/");
    expect(l.meta.course).toBe(course);
    // 코어는 NN-slug(NN = order, 두 자리), 선택 트랙은 <코드 소문자>-slug (예: m1-slug)
    const prefix =
      l.meta.track === "optional" ? (l.meta.code ?? "").toLowerCase() : String(l.meta.order).padStart(2, "0");
    expect(prefix).not.toBe("");
    expect(file).toBe(`${prefix}-${l.meta.slug}`);
    expect(courseList.some((c) => c.slug === l.meta.course)).toBe(true);
  });

  it("강의 slug가 예약어(all·complete·experienced·diagnostic)가 아니다", () => {
    for (const l of lessons) expect(RESERVED_LESSON_SLUGS as readonly string[]).not.toContain(l.meta.slug);
  });

  it("코스는 course.json 하나씩, 폴더 이름 = slug = id이고 slug가 겹치지 않는다", () => {
    expect(courses.length).toBeGreaterThan(0);
    for (const { rel, course } of courses) {
      expect(rel).toBe(`courses/${course.slug}/course.json`);
      expect(course.id).toBe(course.slug);
    }
    expect(new Set(courseList.map((c) => c.slug)).size).toBe(courseList.length);
    expect(courseList.map((c) => c.slug)).toEqual(expect.arrayContaining(["beginner", "intermediate", "advanced", "expert"]));
  });

  it("전문가 코스는 숨김이고 아직 열지 않았다", () => {
    const expert = courseList.find((c) => c.slug === "expert");
    expect(expert).toMatchObject({ level: "전문가", visibility: "hidden", status: "coming-soon" });
    expect(expert?.outline).toHaveLength(9);
  });

  it("course.json의 next는 실제 코스를 가리킨다", () => {
    for (const c of courseList) {
      if (c.next) expect(courseList.some((x) => x.slug === c.next)).toBe(true);
    }
  });

  it("outline에 읽기·실습 분이 있으면 합이 minutes와 같다", () => {
    for (const c of courseList) {
      for (const o of c.outline) {
        if (o.readMinutes !== undefined && o.practiceMinutes !== undefined) {
          expect(o.readMinutes + o.practiceMinutes, `${c.slug} ${o.order}강`).toBe(o.minutes);
        }
      }
    }
  });

  it("선택 트랙 outline은 order 101 이상, 코어는 100 이하다", () => {
    for (const c of courseList) {
      for (const o of c.outline) {
        expect(o.order >= OPTIONAL_ORDER_START, `${c.slug} ${o.order}`).toBe((o.track ?? "core") === "optional");
      }
    }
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

  it("강의 order가 코스 목차 안에 있다(다른 강의에 합쳐진 강의는 목차에 없어도 된다)", () => {
    for (const l of lessons.filter((x) => !x.meta.mergedInto)) {
      const course = courseList.find((c) => c.slug === l.meta.course);
      expect(course?.outline.some((o) => o.order === l.meta.order)).toBe(true);
    }
  });

  it("mergedInto는 같은 코스의 합쳐지지 않은 강의 slug를 가리킨다", () => {
    for (const l of lessons.filter((x) => x.meta.mergedInto)) {
      const target = lessons.find((t) => t.meta.course === l.meta.course && t.meta.slug === l.meta.mergedInto);
      expect(target, `${l.rel}: mergedInto ${l.meta.mergedInto}`).toBeDefined();
      expect(target?.meta.mergedInto, `${l.rel}: 대상이 다시 합쳐진 강의`).toBeUndefined();
    }
  });

  it("legacyIds는 다른 강의가 쓰는 id와 겹치지 않고, 같은 id를 두 강의가 이어받지 않는다", () => {
    const ownIds = new Set(lessons.filter((l) => !l.meta.mergedInto).map((l) => l.meta.id));
    const claimed = new Map<string, string>();
    for (const l of lessons) {
      for (const old of l.meta.legacyIds) {
        expect(ownIds.has(old), `${l.rel}: legacyIds ${old}는 살아 있는 다른 강의의 id예요`).toBe(false);
        expect(claimed.has(old), `${l.rel}: legacyIds ${old}를 ${claimed.get(old)}도 이어받아요`).toBe(false);
        claimed.set(old, l.rel);
      }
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

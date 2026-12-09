import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const parseCalls = vi.hoisted(() => ({ count: 0 }));

// MDX frontmatter 파싱 횟수를 센다(readContent가 파일마다 gray-matter를 한 번 부른다).
vi.mock("gray-matter", async (importOriginal) => {
  const actual = await importOriginal<{ default: (...args: unknown[]) => unknown }>();
  const counted = (...args: unknown[]) => {
    parseCalls.count += 1;
    return actual.default(...args);
  };
  return { default: Object.assign(counted, actual.default) };
});

async function loadContent() {
  vi.resetModules();
  return import("@/lib/content");
}

beforeEach(() => {
  parseCalls.count = 0;
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("콘텐츠 로더 메모이제이션 (P-06)", () => {
  it("운영에서는 getLessons를 여러 번 불러도 MDX를 한 번만 파싱한다", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const { getLessons, getLesson } = await loadContent();
    const first = getLessons();
    const afterFirst = parseCalls.count;
    expect(first.length).toBeGreaterThan(0);
    expect(afterFirst).toBeGreaterThan(0);

    getLessons("beginner");
    getLessons();
    getLesson(first[0].course, first[0].slug);
    expect(parseCalls.count).toBe(afterFirst);
  });

  it("운영에서는 가이드·템플릿·코스도 한 번만 읽는다", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const { getGuides, getPrompts, getAllCourses } = await loadContent();
    getGuides();
    getPrompts();
    getAllCourses();
    const after = parseCalls.count;
    getGuides("basics");
    getGuides();
    getPrompts();
    getAllCourses();
    expect(parseCalls.count).toBe(after);
  });

  it("개발·테스트에서는 캐시하지 않아 호출마다 다시 읽는다(HMR 보존)", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const { getLessons } = await loadContent();
    getLessons();
    const afterFirst = parseCalls.count;
    getLessons();
    expect(parseCalls.count).toBe(afterFirst * 2);
  });

  it("캐시된 값을 호출자가 바꿔도 다음 호출에 영향이 없다", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const { getLessons, getGuides, getAllCourses } = await loadContent();
    const lessons = getLessons();
    const title = lessons[0].title;
    const firstOutcome = lessons[0].outcomes[0];
    lessons[0].title = "바뀐 제목";
    lessons[0].outcomes.push("끼어든 항목");
    lessons.length = 0;

    const again = getLessons();
    expect(again.length).toBeGreaterThan(0);
    expect(again[0].title).toBe(title);
    expect(again[0].outcomes).not.toContain("끼어든 항목");
    expect(again[0].outcomes[0]).toBe(firstOutcome);

    const guides = getGuides();
    guides.length = 0;
    expect(getGuides().length).toBeGreaterThan(0);

    const courses = getAllCourses();
    courses.length = 0;
    expect(getAllCourses().length).toBeGreaterThan(0);
  });

  it("운영 캐시를 써도 결과가 캐시하지 않은 결과와 같다", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const cached = await loadContent();
    const a = cached.getLessons();
    const b = cached.getLessons();
    expect(b).toEqual(a);
    expect(b).not.toBe(a);
  });
});

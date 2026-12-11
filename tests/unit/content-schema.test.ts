import { describe, expect, it } from "vitest";
import {
  checkLessonSections,
  courseSchema,
  isCourseVisible,
  lessonSchema,
  LEVELS,
  promptSchema,
  OPTIONAL_ORDER_START,
  RESERVED_LESSON_SLUGS,
  sortCourses,
} from "@/lib/content/schema";

const quiz = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    id: `q${i + 1}`,
    question: `질문 ${i + 1}번이에요`,
    options: [
      { id: "a", text: "가" },
      { id: "b", text: "나" },
    ],
    answerId: "a",
    explanation: "가가 정답이에요.",
  }));

/** 규격 v1(필드 추가 전) 강의 프런트매터 그대로. 새 필드를 하나도 쓰지 않는다. */
const OLD_LESSON = {
  id: "beginner-99",
  slug: "old-lesson",
  title: "옛 강의",
  description: "규격 v1 시절에 쓴 강의 프런트매터예요. 새 필드가 없어요.",
  tools: ["chatgpt"],
  level: "초급",
  lastVerified: "2026-10-20",
  status: "approved",
  course: "beginner",
  order: 3,
  minutes: 9,
  outcomes: ["하나"],
  quiz: quiz(2),
};

const V2_LESSON = {
  ...OLD_LESSON,
  layout: "v2",
  readMinutes: 5,
  practiceMinutes: 10,
  minutes: 15,
  quiz: quiz(3),
};

const issuesOf = (r: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  r.success ? [] : r.error!.issues.map((i) => `${i.path.join(".")}: ${i.message}`);

describe("lessonSchema 규격 v2: 기본값", () => {
  it("옛 프런트매터가 새 필드 없이 그대로 통과하고 기본값이 채워진다", () => {
    const l = lessonSchema.parse(OLD_LESSON);
    expect(l.layout).toBe("classic");
    expect(l.track).toBe("core");
    expect(l.isCard).toBe(false);
    expect(l.safetyCard).toBe(false);
    expect(l.savePoints).toEqual([]);
    expect(l.needsPaid).toBe("none");
    expect(l.prereq).toEqual([]);
    expect(l.legacyIds).toEqual([]);
    expect(l.lifeVersion).toBe(false);
    expect(l.code).toBeUndefined();
    expect(l.readMinutes).toBeUndefined();
    expect(l.practiceMinutes).toBeUndefined();
    expect(l.freeAlternative).toBeUndefined();
    expect(l.mergedInto).toBeUndefined();
  });

  it("classic 강의의 퀴즈는 여전히 2~3문항이다", () => {
    expect(lessonSchema.safeParse({ ...OLD_LESSON, quiz: quiz(1) }).success).toBe(false);
    expect(lessonSchema.safeParse({ ...OLD_LESSON, quiz: quiz(3) }).success).toBe(true);
    expect(issuesOf(lessonSchema.safeParse({ ...OLD_LESSON, quiz: quiz(4) }))).toContain(
      "quiz: classic 강의의 퀴즈는 2~3문항이에요",
    );
  });

  it("level에 전문가를 쓸 수 있다", () => {
    expect(LEVELS).toEqual(["초급", "중급", "고급", "전문가"]);
    expect(lessonSchema.safeParse({ ...OLD_LESSON, level: "전문가" }).success).toBe(true);
  });
});

describe("lessonSchema 규격 v2: 규칙", () => {
  it("v2 강의가 올바르면 통과한다", () => {
    expect(lessonSchema.safeParse(V2_LESSON).success).toBe(true);
  });

  it("v2는 readMinutes·practiceMinutes가 필요하고 합이 minutes와 같아야 한다", () => {
    const bare: Record<string, unknown> = { ...V2_LESSON };
    delete bare.readMinutes;
    delete bare.practiceMinutes;
    const missing = issuesOf(lessonSchema.safeParse(bare));
    expect(missing).toContain("readMinutes: v2 강의에는 readMinutes가 필요해요");
    expect(missing).toContain("practiceMinutes: v2 강의에는 practiceMinutes가 필요해요");
    expect(issuesOf(lessonSchema.safeParse({ ...V2_LESSON, minutes: 14 }))).toContain(
      "minutes: minutes는 readMinutes + practiceMinutes와 같아야 해요",
    );
  });

  it("v2 퀴즈는 3~5문항이다", () => {
    expect(lessonSchema.safeParse({ ...V2_LESSON, quiz: quiz(2) }).success).toBe(false);
    expect(lessonSchema.safeParse({ ...V2_LESSON, quiz: quiz(5) }).success).toBe(true);
    expect(lessonSchema.safeParse({ ...V2_LESSON, quiz: quiz(6) }).success).toBe(false);
  });

  it("실습이 있는 v2 강의는 25분 이하다", () => {
    const long = { ...V2_LESSON, readMinutes: 10, practiceMinutes: 16, minutes: 26 };
    expect(lessonSchema.safeParse(long).success).toBe(false);
    expect(lessonSchema.safeParse({ ...long, practiceMinutes: 15, minutes: 25 }).success).toBe(true);
  });

  it("카드는 7분 이하다", () => {
    expect(lessonSchema.safeParse({ ...OLD_LESSON, isCard: true, minutes: 7 }).success).toBe(true);
    expect(lessonSchema.safeParse({ ...OLD_LESSON, isCard: true, minutes: 8 }).success).toBe(false);
  });

  it("유료가 필요한 강의는 무료 대체가 있어야 한다", () => {
    expect(lessonSchema.safeParse({ ...OLD_LESSON, needsPaid: "required" }).success).toBe(false);
    expect(lessonSchema.safeParse({ ...OLD_LESSON, needsPaid: "optional" }).success).toBe(false);
    expect(
      lessonSchema.safeParse({ ...OLD_LESSON, needsPaid: "required", freeAlternative: "샘플 응답으로 따라 해요" })
        .success,
    ).toBe(true);
    expect(lessonSchema.safeParse({ ...OLD_LESSON, needsPaid: "none" }).success).toBe(true);
  });

  it("저장 지점은 4개까지, id가 겹치면 안 된다", () => {
    const sp = (id: string) => ({ id, label: "저장" });
    expect(lessonSchema.safeParse({ ...OLD_LESSON, savePoints: [sp("a"), sp("b"), sp("c"), sp("d")] }).success).toBe(true);
    expect(
      lessonSchema.safeParse({ ...OLD_LESSON, savePoints: [sp("a"), sp("b"), sp("c"), sp("d"), sp("e")] }).success,
    ).toBe(false);
    expect(lessonSchema.safeParse({ ...OLD_LESSON, savePoints: [sp("a"), sp("a")] }).success).toBe(false);
  });

  it("선택 트랙은 order 101부터, 코어는 100 이하다", () => {
    expect(lessonSchema.safeParse({ ...OLD_LESSON, track: "optional", order: OPTIONAL_ORDER_START, code: "M1" }).success).toBe(true);
    expect(lessonSchema.safeParse({ ...OLD_LESSON, track: "optional", order: 5, code: "M1" }).success).toBe(false);
    expect(lessonSchema.safeParse({ ...OLD_LESSON, order: OPTIONAL_ORDER_START }).success).toBe(false);
  });

  it.each([...RESERVED_LESSON_SLUGS])("slug 예약어 %s는 쓸 수 없다", (slug) => {
    expect(lessonSchema.safeParse({ ...OLD_LESSON, slug }).success).toBe(false);
  });

  it("mergedInto·legacyIds·prereq 같은 호환 필드를 받는다", () => {
    const l = lessonSchema.parse({
      ...OLD_LESSON,
      mergedInto: "be-specific",
      legacyIds: ["beginner-04"],
      prereq: ["beginner-01"],
      lifeVersion: true,
      safetyCard: true,
      code: "0",
    });
    expect(l.mergedInto).toBe("be-specific");
    expect(l.legacyIds).toEqual(["beginner-04"]);
    expect(l.prereq).toEqual(["beginner-01"]);
    expect(l.lifeVersion && l.safetyCard).toBe(true);
    expect(l.code).toBe("0");
  });
});

const COURSE = {
  id: "demo",
  slug: "demo",
  level: "초급",
  title: "데모 코스",
  status: "open",
  summary: "데모 코스 요약이에요.",
  description: "데모 코스 설명이에요. 테스트에서만 써요.",
  outcomes: [{ title: "성과", detail: "세부" }],
  outline: [{ order: 1, title: "첫 강의", goal: "목표", minutes: 5, quizCount: 2 }],
  next: null,
};

describe("courseSchema 규격 v2", () => {
  it("옛 course 데이터(visibility·새 outline 필드 없음)가 통과하고 기본값이 채워진다", () => {
    const c = courseSchema.parse(COURSE);
    expect(c.visibility).toBe("public");
    expect(isCourseVisible(c)).toBe(true);
    expect(c.outline[0].track ?? "core").toBe("core");
    expect(c.outline[0].isCard ?? false).toBe(false);
    expect(c.outline[0].code).toBeUndefined();
    expect(c.outline[0].readMinutes).toBeUndefined();
  });

  it("hidden 코스는 coming-soon이어야 한다(open 금지)", () => {
    expect(courseSchema.safeParse({ ...COURSE, visibility: "hidden" }).success).toBe(false);
    const hidden = courseSchema.parse({ ...COURSE, visibility: "hidden", status: "coming-soon", level: "전문가" });
    expect(isCourseVisible(hidden)).toBe(false);
  });

  it("outline order가 겹치거나 next가 자기 자신이면 거부한다", () => {
    const dup = { ...COURSE, outline: [COURSE.outline[0], COURSE.outline[0]] };
    expect(courseSchema.safeParse(dup).success).toBe(false);
    expect(courseSchema.safeParse({ ...COURSE, next: "demo" }).success).toBe(false);
  });

  it("outline에 선택 트랙·코드·카드·읽기/실습 분을 적을 수 있다", () => {
    const c = courseSchema.parse({
      ...COURSE,
      outline: [
        { order: 1, title: "코어", goal: "목표", minutes: 7, quizCount: 3, isCard: true, code: "0", readMinutes: 3, practiceMinutes: 4 },
        { order: 101, title: "선택", goal: "목표", minutes: 10, quizCount: 3, track: "optional", code: "M1" },
      ],
    });
    expect(c.outline[1]).toMatchObject({ track: "optional", code: "M1" });
  });
});

describe("sortCourses", () => {
  it("정해진 순서(초급·중급·고급·전문가)로 정렬하고 모르는 코스는 뒤에 slug 순으로 둔다", () => {
    const input = [{ slug: "zzz" }, { slug: "expert" }, { slug: "beginner" }, { slug: "aaa" }, { slug: "advanced" }, { slug: "intermediate" }];
    expect(sortCourses(input).map((c) => c.slug)).toEqual(["beginner", "intermediate", "advanced", "expert", "aaa", "zzz"]);
    expect(input[0].slug).toBe("zzz"); // 원본은 바뀌지 않는다
  });
});

describe("checkLessonSections", () => {
  const classic = "<Concept>\na\n</Concept>\n<Example>\nb\n</Example>\n<Practice>\nc\n</Practice>";

  it("classic: 기본 인자는 classic 규칙이다", () => {
    expect(checkLessonSections(classic)).toEqual([]);
    expect(checkLessonSections(classic, "classic")).toEqual([]);
    expect(checkLessonSections("<Concept>\na\n</Concept>")[0]).toMatch(/순서로 한 번씩/);
  });

  const v2 = "<Today>\na\n</Today>\n<Practice>\nb\n</Practice>\n<Check>\nc\n</Check>";

  it("v2: Today → Practice → Check가 한 번씩이면 통과", () => {
    expect(checkLessonSections(v2, "v2")).toEqual([]);
  });

  it("v2: More·Stuck는 0~1회 허용, 2회는 거부", () => {
    expect(checkLessonSections(`${v2}\n<More>\nm\n</More>\n<Stuck>\ns\n</Stuck>`, "v2")).toEqual([]);
    const twice = `${v2}\n<More>\nm\n</More>\n<More>\nm\n</More>`;
    expect(checkLessonSections(twice, "v2").join(" ")).toMatch(/<More>는 한 번까지만/);
  });

  it("v2: 순서가 틀리거나 빠지면 거부, classic 구획은 v2에서 통하지 않는다", () => {
    expect(checkLessonSections("<Practice>\nb\n</Practice>\n<Today>\na\n</Today>\n<Check>\nc\n</Check>", "v2")).not.toEqual([]);
    expect(checkLessonSections(classic, "v2")).not.toEqual([]);
    expect(checkLessonSections(v2, "classic")).not.toEqual([]);
  });

  it("카드는 Today·Practice·Check만 허용한다", () => {
    expect(checkLessonSections(v2, "v2", { isCard: true })).toEqual([]);
    expect(checkLessonSections(`${v2}\n<More>\nm\n</More>`, "v2", { isCard: true }).join(" ")).toMatch(/카드는/);
  });

  it("닫는 태그가 없으면 알려 준다", () => {
    expect(checkLessonSections("<Today>\na\n<Practice>\nb\n</Practice>\n<Check>\nc\n</Check>", "v2")).toContain(
      "</Today> 닫는 태그가 없어요",
    );
  });
});

describe("promptSchema 변수: 따옴표 없는 쉼표로 잘린 placeholder", () => {
  const base = {
    id: "prompt-sample",
    slug: "sample",
    title: "예시 템플릿",
    description: "변수 규칙을 확인하려고 만든 예시 템플릿 프롬프트예요.",
    tools: ["chatgpt"],
    level: "초급",
    category: "업무",
    lastVerified: "2026-12-11",
    status: "approved",
    template: "{{items}}를 정리해 줘.",
  };

  it("모르는 키가 붙은 변수(YAML이 쉼표에서 자른 흔적)를 거부한다", () => {
    const broken = { key: "items", label: "항목", placeholder: "사과", required: true, "배": null };
    expect(promptSchema.safeParse({ ...base, variables: [broken] }).success).toBe(false);
  });

  it("쉼표가 든 placeholder를 통째로 받으면 통과한다", () => {
    const ok = { key: "items", label: "항목", placeholder: "사과, 배", required: true };
    expect(promptSchema.safeParse({ ...base, variables: [ok] }).success).toBe(true);
  });
});

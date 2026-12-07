import { describe, expect, it } from "vitest";
import {
  deriveCourseRevision,
  deriveCourseView,
  type CourseProgressInput,
} from "@/components/learn/course-progress";
import { courseProgress, effectiveRecord, effectiveStatus } from "@/lib/progress/selectors";
import { parseProgress } from "@/lib/progress/schema";
import type { LessonRef } from "@/lib/progress/types";

/*
 * 개편 호환: 옛 강의 id(beginner-01..10)로 저장된 진도 JSON을 고쳐 쓰지 않고,
 * 새 강의 구성(legacyIds)으로 읽었을 때 코스 화면이 맞게 나오는지 본다.
 */

const lesson = (
  id: string,
  order: number,
  extra: Partial<LessonRef> = {},
): LessonRef => ({ id, slug: `s-${id}`, title: `제목 ${id}`, order, ...extra });

/** 부록 A의 일부를 줄여 옮긴 새 구성: 새 강 3개 + 옛 강을 이어받은 강 + 선택 모듈 */
const REMAPPED: readonly LessonRef[] = [
  lesson("beginner-11", 1, { code: "1" }), // 새 강(옛 기록 없음)
  lesson("beginner-02", 2), // 그대로 유지
  lesson("beginner-03", 6, { legacyIds: ["beginner-04"] }), // 03+04 합침
  lesson("beginner-05", 7),
  lesson("beginner-01", 10, { code: "10" }), // 옛 1강이 뒤로 이동
  lesson("beginner-opt-1", 101, { code: "M1", track: "optional" }),
];

const input: CourseProgressInput = {
  courseId: "beginner",
  courseSlug: "beginner",
  courseTitle: "초급 코스",
  total: 5, // 코어 5강(선택 제외)
  orders: [1, 2, 6, 7, 10],
  optionalOrders: [101],
  lessons: REMAPPED,
};

const done = (id: string, at = "2026-11-01T00:00:00.000Z") => ({
  lessonId: id,
  courseId: "beginner",
  tabsSeen: ["concept", "example", "practice", "quiz"],
  quizPassedAt: at,
  completedAt: at,
});

/** localStorage에서 읽은 문자열 그대로 파싱한다(저장 형식 검사기를 통과해야 한다). */
function stored(over: Record<string, unknown>) {
  const raw = JSON.stringify({
    version: 1,
    lessons: {},
    lastPosition: {},
    badges: {},
    waitlist: [],
    bookmarks: [],
    ...over,
  });
  return { raw, state: parseProgress(JSON.parse(raw)) };
}

const allOld = Object.fromEntries(
  Array.from({ length: 10 }, (_, i) => {
    const id = `beginner-${String(i + 1).padStart(2, "0")}`;
    return [id, done(id)];
  }),
);

describe("개편 전 진도를 새 구성으로 읽기", () => {
  it("fixture 1: 10강 완료 + 수료 배지 → 옛 id를 이어받은 강만 완료, 새 강은 남고 수료는 아님", () => {
    const { state } = stored({ lessons: allOld, badges: { beginner: { earnedAt: "2026-11-02T00:00:00.000Z" } } });
    const view = deriveCourseView(state, input);
    // 완료: 02, 03(+04), 05, 01 → 4개. 새 beginner-11만 남는다.
    expect(view.done).toBe(4);
    expect(view.total).toBe(5);
    expect(view.complete).toBe(false);
    expect(view.resume?.lesson.id).toBe("beginner-11");
    expect(view.steps).toMatchObject({ 1: "current", 2: "done", 6: "done", 7: "done", 10: "done" });
    // 배지는 지우지 않는다
    expect(state.badges.beginner).toBeDefined();
  });

  it("fixture 1: 개편 안내는 새로 생긴 강만 보여 준다(배지 유지)", () => {
    const { state } = stored({ lessons: allOld, badges: { beginner: { earnedAt: "2026-11-02T00:00:00.000Z" } } });
    const rev = deriveCourseRevision(state, input);
    expect(rev).toMatchObject({ done: 4, total: 5 });
    expect(rev?.remaining.map((l) => l.id)).toEqual(["beginner-11"]);
  });

  it("fixture 1: 새 강까지 끝내면 안내가 사라지고 수료가 된다", () => {
    const { state } = stored({
      lessons: { ...allOld, "beginner-11": done("beginner-11") },
      badges: { beginner: { earnedAt: "2026-11-02T00:00:00.000Z" } },
    });
    expect(deriveCourseView(state, input).complete).toBe(true);
    expect(deriveCourseRevision(state, input)).toBeNull();
  });

  it("배지가 없으면 개편 안내를 띄우지 않는다", () => {
    const { state } = stored({ lessons: allOld });
    expect(deriveCourseRevision(state, input)).toBeNull();
  });

  it("fixture 2: 03만 끝낸 사람은 합쳐진 새 강(03)을 끝낸 것으로 본다", () => {
    const { state } = stored({ lessons: { "beginner-03": done("beginner-03") } });
    expect(deriveCourseView(state, input).steps[6]).toBe("done");
    expect(deriveCourseView(state, input).done).toBe(1);
  });

  it("fixture 3: 04(합쳐져 사라진 강)만 끝낸 사람도 새 강(03)을 끝낸 것으로 본다", () => {
    const { state } = stored({ lessons: { "beginner-04": done("beginner-04", "2026-10-05T00:00:00.000Z") } });
    expect(effectiveStatus(state, REMAPPED[2])).toBe("done");
    expect(deriveCourseView(state, input).done).toBe(1);
    expect(effectiveRecord(state, REMAPPED[2])?.completedAt).toBe("2026-10-05T00:00:00.000Z");
    // 자기 id의 기록은 만들어지지 않는다(읽는 쪽에서만 해석)
    expect(state.lessons["beginner-03"]).toBeUndefined();
  });

  it("04를 시작만 했으면 새 강은 '진행 중'이다", () => {
    const { state } = stored({
      lessons: { "beginner-04": { lessonId: "beginner-04", courseId: "beginner", tabsSeen: ["concept"] } },
    });
    expect(effectiveStatus(state, REMAPPED[2])).toBe("started");
    expect(deriveCourseView(state, input).hasProgress).toBe(true);
  });

  it("fixture 4: 마지막 위치 탭이 concept(옛 값)여도 읽고 이어서 듣기 대상을 낸다", () => {
    const { state } = stored({
      lastPosition: {
        beginner: {
          lessonId: "beginner-05",
          lessonSlug: "s-beginner-05",
          lessonTitle: "제목 beginner-05",
          order: 5,
          tab: "concept",
          at: "2026-11-03T00:00:00.000Z",
        },
      },
    });
    const view = deriveCourseView(state, input);
    expect(view.resume?.lesson.id).toBe("beginner-05");
    expect(view.resume?.tab).toBe("concept");
  });

  it("fixture 5: 빈 진도는 처음부터 시작하게 한다", () => {
    const { state } = stored({});
    const view = deriveCourseView(state, input);
    expect(view).toMatchObject({ done: 0, total: 5, complete: false, hasProgress: false });
    expect(view.resume?.lesson.id).toBe("beginner-11");
    expect(deriveCourseRevision(state, input)).toBeNull();
  });

  it("읽기만 한다: 해석 전후로 저장 상태 객체가 같다", () => {
    const { state, raw } = stored({ lessons: allOld });
    const before = JSON.stringify(state);
    deriveCourseView(state, input);
    deriveCourseRevision(state, input);
    expect(JSON.stringify(state)).toBe(before);
    expect(JSON.parse(raw).lessons["beginner-04"]).toBeDefined();
  });
});

describe("코어·선택 분리", () => {
  it("선택 강의를 끝내도 수료 기준 done에는 들어가지 않는다", () => {
    const { state } = stored({ lessons: { "beginner-opt-1": done("beginner-opt-1") } });
    const view = deriveCourseView(state, input);
    expect(view.done).toBe(0);
    expect(view.optionalDone).toBe(1);
    expect(view.optionalTotal).toBe(1);
    expect(view.hasProgress).toBe(true);
    expect(view.steps[101]).toBe("done");
  });

  it("다음 강의·현재 단계는 코어에서만 고른다", () => {
    const { state } = stored({});
    const view = deriveCourseView(state, input);
    expect(view.steps[101]).toBe("todo");
    expect(view.steps[1]).toBe("current");
  });

  it("코어를 모두 끝내면 선택을 안 들어도 수료다", () => {
    const ids = ["beginner-11", "beginner-02", "beginner-03", "beginner-05", "beginner-01"];
    const { state } = stored({ lessons: Object.fromEntries(ids.map((id) => [id, done(id)])) });
    expect(deriveCourseView(state, input).complete).toBe(true);
  });

  it("courseProgress는 옛 id를 가진 강의 정보도 받는다", () => {
    const { state } = stored({ lessons: { "beginner-04": done("beginner-04") } });
    const p = courseProgress(state, "beginner", REMAPPED.filter((l) => l.track !== "optional"));
    expect(p).toMatchObject({ done: 1, total: 5, complete: false, nextLessonId: "beginner-11" });
    // 문자열 id 목록도 그대로 받는다(기존 호출)
    expect(courseProgress(state, "beginner", ["beginner-04", "beginner-03"]).done).toBe(1);
  });
});

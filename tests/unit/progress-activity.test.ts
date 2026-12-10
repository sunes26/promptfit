import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MAX_ACTIVE_DAYS,
  addActiveDay,
  collectActiveDays,
  firstStreakReached,
  kstDay,
  normalizeDays,
  recentDays,
  shiftDay,
  streakOf,
} from "@/lib/progress/activity";
import { reduceComplete, reduceQuiz, reduceSavePoint, reduceTabSeen } from "@/lib/progress/reducers";
import { parseProgress } from "@/lib/progress/schema";
import { EMPTY_PROGRESS } from "@/lib/progress/store";
import type { ProgressState } from "@/lib/progress/types";

const empty = (): ProgressState => ({ ...EMPTY_PROGRESS, lessons: {}, lastPosition: {}, badges: {} });
const lesson = { id: "l1", slug: "lesson-1", title: "강의 1", order: 1 };

afterEach(() => {
  vi.useRealTimers();
});

describe("kstDay", () => {
  it("한국 자정(UTC 15:00)을 경계로 날짜가 바뀐다", () => {
    expect(kstDay("2026-12-09T14:59:59.999Z")).toBe("2026-12-09");
    expect(kstDay("2026-12-09T15:00:00.000Z")).toBe("2026-12-10");
  });
  it("시간대가 붙은 시각도 한국 날짜로 바꾼다", () => {
    expect(kstDay("2026-12-10T00:30:00+09:00")).toBe("2026-12-10");
    expect(kstDay("2026-12-09T23:30:00-08:00")).toBe("2026-12-10");
    expect(kstDay(new Date(Date.UTC(2026, 11, 31, 15)))).toBe("2027-01-01");
  });
  it("읽을 수 없는 값은 null", () => {
    expect(kstDay("not a date")).toBeNull();
  });
});

describe("shiftDay", () => {
  it("월·연·윤달 경계를 넘는다", () => {
    expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftDay("2027-03-01", -1)).toBe("2027-02-28");
    expect(shiftDay("2028-03-01", -1)).toBe("2028-02-29");
  });
});

describe("normalizeDays / addActiveDay", () => {
  it("틀린 값과 없는 날짜를 버리고 정렬·중복 제거한다", () => {
    expect(normalizeDays(["2026-12-02", "2026-12-01", "2026-12-02", "2026-02-31", "x", 3, null])).toEqual([
      "2026-12-01",
      "2026-12-02",
    ]);
  });
  it("최근 400개만 남긴다", () => {
    const days = Array.from({ length: MAX_ACTIVE_DAYS + 10 }, (_, i) => shiftDay("2025-01-01", i));
    const kept = normalizeDays(days);
    expect(kept).toHaveLength(MAX_ACTIVE_DAYS);
    expect(kept[0]).toBe(days[10]);
    expect(kept.at(-1)).toBe(days.at(-1));
  });
  it("이미 있는 날이면 같은 배열을 돌려준다", () => {
    const list = ["2026-12-01"];
    expect(addActiveDay(list, "2026-12-01")).toBe(list);
    expect(addActiveDay(list, "2026-11-30")).toEqual(["2026-11-30", "2026-12-01"]);
    expect(list).toEqual(["2026-12-01"]);
  });
});

describe("streakOf", () => {
  const today = "2026-12-10";
  it("기록이 없으면 0", () => {
    expect(streakOf([], today)).toEqual({ current: 0, longest: 0, studiedToday: false });
  });
  it("오늘까지 이어진 연속을 센다", () => {
    expect(streakOf(["2026-12-08", "2026-12-09", "2026-12-10"], today)).toEqual({
      current: 3,
      longest: 3,
      studiedToday: true,
    });
  });
  it("오늘 아직 안 했어도 어제까지 이어졌으면 유지한다", () => {
    expect(streakOf(["2026-12-08", "2026-12-09"], today)).toEqual({ current: 2, longest: 2, studiedToday: false });
  });
  it("이틀 이상 쉬면 끊긴다(최장은 남는다)", () => {
    expect(streakOf(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-08"], today)).toEqual({
      current: 0,
      longest: 3,
      studiedToday: false,
    });
  });
  it("하루 빈 날이 있으면 새로 센다", () => {
    const s = streakOf(["2026-12-05", "2026-12-06", "2026-12-08", "2026-12-09", "2026-12-10"], today);
    expect(s.current).toBe(3);
    expect(s.longest).toBe(3);
  });
  it("해를 넘겨도 이어진다", () => {
    expect(streakOf(["2026-12-30", "2026-12-31", "2027-01-01"], "2027-01-01").current).toBe(3);
  });
  it("미래 날짜(시계가 틀린 기기)와 중복은 무시한다", () => {
    expect(streakOf(["2026-12-10", "2026-12-10", "2026-12-11"], today)).toEqual({
      current: 1,
      longest: 1,
      studiedToday: true,
    });
  });
});

describe("firstStreakReached", () => {
  it("처음으로 n일을 채운 날을 돌려준다", () => {
    const days = ["2026-11-01", "2026-11-02", "2026-11-04", "2026-11-05", "2026-11-06"];
    expect(firstStreakReached(days, 1)).toBe("2026-11-01");
    expect(firstStreakReached(days, 2)).toBe("2026-11-02");
    expect(firstStreakReached(days, 3)).toBe("2026-11-06");
    expect(firstStreakReached(days, 4)).toBeNull();
  });
});

describe("recentDays", () => {
  it("오늘로 끝나는 n일을 오래된 날부터 낸다", () => {
    const cells = recentDays(["2026-12-10", "2026-12-08"], "2026-12-10", 3);
    expect(cells).toEqual([
      { day: "2026-12-08", active: true, isToday: false },
      { day: "2026-12-09", active: false, isToday: false },
      { day: "2026-12-10", active: true, isToday: true },
    ]);
  });
});

describe("collectActiveDays", () => {
  it("저장된 날과 기존 기록의 시각을 한국 날짜로 합친다", () => {
    const state: ProgressState = {
      ...empty(),
      activeDays: ["2026-12-01"],
      lessons: {
        l1: {
          lessonId: "l1",
          courseId: "c",
          tabsSeen: [],
          completedAt: "2026-12-02T15:30:00Z",
          quizPassedAt: "2026-12-02T01:00:00Z",
          lastQuiz: { answers: {}, correctIds: [], at: "2026-12-04T03:00:00Z" },
        },
      },
      lastPosition: {
        c: { lessonId: "l1", lessonSlug: "s", lessonTitle: "t", order: 1, tab: "concept", at: "2026-12-05T00:00:00Z" },
      },
      badges: { c: { earnedAt: "2026-12-02T15:31:00Z" } },
    };
    expect(collectActiveDays(state)).toEqual(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"]);
  });
});

describe("학습한 날 기록(reducers)", () => {
  it("학습 행동이 있으면 그 한국 날짜를 남기고, 같은 날 같은 행동이면 상태를 그대로 둔다", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-09T14:59:00Z"));
    const a = reduceTabSeen(empty(), "c", lesson, "concept");
    expect(a.activeDays).toEqual(["2026-12-09"]);
    expect(reduceTabSeen(a, "c", lesson, "concept")).toBe(a);
    vi.setSystemTime(new Date("2026-12-09T15:01:00Z"));
    const b = reduceTabSeen(a, "c", lesson, "concept");
    expect(b.activeDays).toEqual(["2026-12-09", "2026-12-10"]);
    expect(b.lastPosition).toBe(a.lastPosition);
  });
  it("퀴즈·완료·저장 지점도 학습한 날로 친다(지점 취소는 아님)", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T03:00:00Z"));
    const a = reduceQuiz(empty(), "c", "l1", { answers: {}, correctIds: [], allCorrect: false });
    vi.setSystemTime(new Date("2026-12-02T03:00:00Z"));
    const b = reduceComplete(a, "c", "l1");
    vi.setSystemTime(new Date("2026-12-03T03:00:00Z"));
    const c = reduceSavePoint(b, "c", "l1", "p1");
    vi.setSystemTime(new Date("2026-12-04T03:00:00Z"));
    const d = reduceSavePoint(c, "c", "l1", "p1", false);
    expect(d.activeDays).toEqual(["2026-12-01", "2026-12-02", "2026-12-03"]);
  });
});

describe("학습한 날 상한", () => {
  it("400개가 찬 뒤 더 오래된 날(시계가 과거인 기기)은 상태를 바꾸지 않는다", () => {
    vi.useFakeTimers();
    const activeDays = Array.from({ length: MAX_ACTIVE_DAYS }, (_, i) => shiftDay("2026-01-01", i));
    const a: ProgressState = { ...empty(), activeDays };
    vi.setSystemTime(new Date("2025-06-01T03:00:00Z"));
    const b = reduceComplete(a, "c", "l1");
    expect(b.activeDays).toBe(activeDays);
  });
});

describe("parseProgress activeDays", () => {
  const base = { version: 1, lessons: {}, lastPosition: {}, badges: {}, waitlist: [], bookmarks: [] };
  it("옛 저장값(필드 없음)은 그대로 읽는다", () => {
    expect(parseProgress(base).activeDays).toBeUndefined();
  });
  it("배열이 아니면 그 필드만 버린다", () => {
    const s = parseProgress({ ...base, waitlist: ["c1"], activeDays: "2026-12-01" });
    expect(s.activeDays).toBeUndefined();
    expect(s.waitlist).toEqual(["c1"]);
  });
  it("틀린 항목은 거르고 나머지는 살린다", () => {
    expect(parseProgress({ ...base, activeDays: ["2026-12-02", 1, "bad", "2026-12-01"] }).activeDays).toEqual([
      "2026-12-01",
      "2026-12-02",
    ]);
  });
});

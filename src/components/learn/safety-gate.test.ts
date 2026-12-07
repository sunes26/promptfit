import { describe, expect, it } from "vitest";
import type { LessonProgress, LessonRef, ProgressState } from "@/lib/progress/types";
import {
  collectSafetyCards,
  deriveExperiencedView,
  pendingSafetyCards,
  resolveLesson,
  safetyGateCards,
  type SafetyCandidate,
} from "./safety-gate";

const lesson = (id: string, order: number, extra: Partial<SafetyCandidate> = {}): SafetyCandidate => ({
  id,
  slug: `s-${id}`,
  title: `강 ${id}`,
  order,
  ...extra,
});

const flagged = [
  lesson("beginner-11", 1),
  lesson("beginner-12", 3, { safetyCard: true }),
  lesson("beginner-13", 4, { safetyCard: true }),
  lesson("beginner-03", 6, { legacyIds: ["beginner-04"] }),
  lesson("beginner-07", 9),
  lesson("opt-1", 101, { track: "optional" }),
];

function doneState(...ids: string[]): ProgressState {
  return {
    version: 1,
    lessons: Object.fromEntries(
      ids.map((id): [string, LessonProgress] => [
        id,
        { lessonId: id, courseId: "beginner", tabsSeen: [], completedAt: "2026-12-07T00:00:00.000Z" },
      ]),
    ),
    lastPosition: {},
    badges: {},
    waitlist: [],
    bookmarks: [],
  };
}

describe("collectSafetyCards", () => {
  it("safetyCard가 켜진 코어 강의를 order 순으로 자동 수집한다", () => {
    expect(collectSafetyCards([...flagged].reverse()).map((l) => l.id)).toEqual(["beginner-12", "beginner-13"]);
  });

  it("표시가 하나도 없으면 대비 id(beginner-12·13)로 찾고, 그것도 없으면 빈 배열", () => {
    const unflagged = flagged.map((l) => ({ ...l, safetyCard: false }));
    expect(collectSafetyCards(unflagged).map((l) => l.id)).toEqual(["beginner-12", "beginner-13"]);
    expect(collectSafetyCards([lesson("beginner-01", 1), lesson("beginner-02", 2)])).toEqual([]);
  });

  it("선택 트랙 강의는 안전 카드로 세지 않는다", () => {
    expect(collectSafetyCards([lesson("x", 101, { track: "optional", safetyCard: true })])).toEqual([]);
  });
});

describe("resolveLesson", () => {
  it("자기 id가 먼저, 없으면 legacyIds로 찾고, 둘 다 없으면 undefined", () => {
    expect(resolveLesson(flagged, "beginner-03")?.id).toBe("beginner-03");
    expect(resolveLesson(flagged, "beginner-04")?.id).toBe("beginner-03");
    expect(resolveLesson(flagged, "beginner-99")).toBeUndefined();
  });
});

describe("deriveExperiencedView (6강 버튼 활성 조건)", () => {
  const cards: LessonRef[] = [lesson("beginner-12", 3), lesson("beginner-13", 4)];

  it("카드를 하나도 안 마쳤으면 비활성, 남은 수가 2", () => {
    const v = deriveExperiencedView(doneState(), cards);
    expect(v.startEnabled).toBe(false);
    expect(v.pendingCount).toBe(2);
  });

  it("한 장만 마쳐도 비활성", () => {
    const v = deriveExperiencedView(doneState("beginner-12"), cards);
    expect(v.startEnabled).toBe(false);
    expect(v.cards.map((c) => c.done)).toEqual([true, false]);
  });

  it("두 장을 모두 마치면 활성", () => {
    expect(deriveExperiencedView(doneState("beginner-12", "beginner-13"), cards).startEnabled).toBe(true);
  });

  it("옛 id(legacyIds)로 끝낸 기록도 완료로 센다", () => {
    const withLegacy = [{ ...cards[0], legacyIds: ["beginner-10"] }, cards[1]];
    expect(deriveExperiencedView(doneState("beginner-10", "beginner-13"), withLegacy).startEnabled).toBe(true);
  });

  it("카드가 아직 없으면 막지 않는다", () => {
    expect(deriveExperiencedView(doneState(), []).startEnabled).toBe(true);
  });
});

describe("pendingSafetyCards / safetyGateCards (게이트 띠 표시 조건)", () => {
  const cards = collectSafetyCards(flagged);

  it("끝낸 카드는 빠지고 남은 카드만 돌려준다", () => {
    expect(pendingSafetyCards(doneState("beginner-12"), cards).map((c) => c.id)).toEqual(["beginner-13"]);
    expect(pendingSafetyCards(doneState("beginner-12", "beginner-13"), cards)).toEqual([]);
  });

  it("안전 카드보다 뒤 order의 코어 강의에만 띠가 선다", () => {
    expect(safetyGateCards(flagged, flagged[3]).map((c) => c.id)).toEqual(["beginner-12", "beginner-13"]);
    expect(safetyGateCards(flagged, flagged[4])).toHaveLength(2);
  });

  it("안전 카드 자신·카드보다 앞 강의·선택 트랙·카드 없는 코스에는 서지 않는다", () => {
    expect(safetyGateCards(flagged, flagged[1])).toEqual([]);
    expect(safetyGateCards(flagged, flagged[2])).toEqual([]);
    expect(safetyGateCards(flagged, flagged[0])).toEqual([]);
    expect(safetyGateCards(flagged, flagged[5])).toEqual([]);
    expect(safetyGateCards([lesson("a", 1), lesson("b", 2)], lesson("b", 2))).toEqual([]);
  });
});

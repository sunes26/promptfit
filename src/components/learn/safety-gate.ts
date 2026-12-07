import { effectiveStatus } from "@/lib/progress/selectors";
import type { LessonRef, ProgressState } from "@/lib/progress/types";

/**
 * "이미 써 봤어요" 경로와 안전 게이트 띠가 같이 쓰는 순수 계산.
 * 안전 카드는 `safetyCard: true`인 강의에서 자동으로 모은다(구현 계획 §2-8).
 * 소프트 게이트(결정 6): 여기 계산은 안내와 버튼 상태에만 쓰이고 강의 접근을 막지 않는다.
 */

/** 경험자 경로가 있는 코스 */
export const EXPERIENCED_COURSE = "beginner";

/** 경험자 경로의 안전 카드 수(화면 문구용). 실제 카드는 원고의 `safetyCard`가 정한다 */
export const EXPECTED_SAFETY_CARDS = 2;

/** 원고에 `safetyCard` 표시가 아직 없을 때 쓰는 대비 id(초급 3·4강 안전 카드, 구현 계획 부록 A) */
export const SAFETY_CARD_FALLBACK_IDS: readonly string[] = ["beginner-12", "beginner-13"];

export interface ExperiencedTarget {
  /** 가리키는 강의 id(새 강이 옛 id를 legacyIds로 이어받았으면 그 강으로 찾는다) */
  id: string;
  /** 강의를 못 찾았을 때 쓰는 표시 */
  fallbackLabel: string;
}

/** 안전 카드 뒤에 가는 곳: 6강(구체적으로 묻기)부터 시작, 9강·13강은 바로가기 */
export const EXPERIENCED_START: ExperiencedTarget = { id: "beginner-03", fallbackLabel: "6강" };
export const EXPERIENCED_SHORTCUTS: readonly ExperiencedTarget[] = [
  { id: "beginner-07", fallbackLabel: "9강" },
  { id: "beginner-09", fallbackLabel: "13강" },
];

/** 안전 카드 판정에 필요한 강의 정보 */
export interface SafetyCandidate extends LessonRef {
  safetyCard?: boolean;
}

function findByIdOrLegacy<T extends LessonRef>(lessons: readonly T[], id: string): T | undefined {
  return lessons.find((l) => l.id === id) ?? lessons.find((l) => l.legacyIds?.includes(id));
}

/** id로 강의를 찾는다. 자기 id가 먼저, 없으면 `legacyIds`에 그 id를 가진 강. 없으면 undefined. */
export function resolveLesson<T extends LessonRef>(lessons: readonly T[], id: string): T | undefined {
  return findByIdOrLegacy(lessons, id);
}

const byOrder = (a: LessonRef, b: LessonRef): number => a.order - b.order;

/**
 * 안전 카드를 순서대로 모은다. 코어 트랙에서 `safetyCard`가 켜진 강의를 쓰고,
 * 하나도 없으면(원고가 아직 없을 때) 대비 id로 찾는다. 그래도 없으면 빈 배열이다.
 */
export function collectSafetyCards<T extends SafetyCandidate>(lessons: readonly T[]): T[] {
  const core = lessons.filter((l) => l.track !== "optional");
  const flagged = core.filter((l) => l.safetyCard === true).sort(byOrder);
  if (flagged.length > 0) return flagged;
  return SAFETY_CARD_FALLBACK_IDS.flatMap((id) => {
    const found = core.find((l) => l.id === id);
    return found ? [found] : [];
  }).sort(byOrder);
}

/** 아직 끝내지 않은 안전 카드(옛 id로 끝낸 기록도 완료로 센다) */
export function pendingSafetyCards(state: ProgressState, cards: readonly LessonRef[]): LessonRef[] {
  return cards.filter((c) => effectiveStatus(state, c) !== "done");
}

export interface ExperiencedView {
  /** 카드와 완료 여부, 순서대로 */
  cards: { lesson: LessonRef; done: boolean }[];
  pendingCount: number;
  /** 안전 카드를 모두 마쳤거나, 마칠 카드가 아직 하나도 없는 상태 */
  startEnabled: boolean;
}

/** 경험자 페이지 상태. 카드가 아직 없으면(준비 중) 시작 버튼을 막지 않는다. */
export function deriveExperiencedView(state: ProgressState, cards: readonly LessonRef[]): ExperiencedView {
  const rows = cards.map((lesson) => ({ lesson, done: effectiveStatus(state, lesson) === "done" }));
  const pendingCount = rows.filter((r) => !r.done).length;
  return { cards: rows, pendingCount, startEnabled: pendingCount === 0 };
}

/**
 * 이 강의 위에 게이트 띠를 띄워야 하는 안전 카드 목록. 띄우지 않을 강의면 빈 배열이다(서버에서 쓴다).
 * 띄우는 조건: 같은 코스에 안전 카드가 있고, 이 강의가 코어 트랙의 안전 카드가 아니며,
 * order가 가장 뒤 안전 카드보다 뒤다. (완료 여부는 클라이언트 띠가 진도로 판단한다.)
 */
export function safetyGateCards<T extends SafetyCandidate>(lessons: readonly T[], lesson: SafetyCandidate): T[] {
  if (lesson.track === "optional") return [];
  const cards = collectSafetyCards(lessons);
  if (cards.length === 0) return [];
  if (cards.some((c) => c.id === lesson.id)) return [];
  const lastCardOrder = Math.max(...cards.map((c) => c.order));
  return lesson.order > lastCardOrder ? cards : [];
}

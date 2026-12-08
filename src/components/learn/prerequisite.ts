import { effectiveStatus } from "@/lib/progress/selectors";
import type { LessonRef, ProgressState } from "@/lib/progress/types";

/**
 * 주소로 바로 들어온 강의의 "앞 강" 안내 대상.
 * 코어 강의이고, 이 강의를 아직 끝내지 않았고, 바로 앞 코어 강의도 끝내지 않았을 때만 앞 강을 돌려준다.
 * 선택 트랙·첫 강의·이미 끝낸 강의는 null. 접근을 막는 용도가 아니라 안내용이다.
 */
export function missingPrerequisite(
  state: ProgressState,
  coreLessons: readonly LessonRef[],
  currentId: string,
): LessonRef | null {
  const index = coreLessons.findIndex((l) => l.id === currentId);
  if (index <= 0) return null;
  const current = coreLessons[index];
  const prev = coreLessons[index - 1];
  if (effectiveStatus(state, current) === "done") return null;
  if (effectiveStatus(state, prev) === "done") return null;
  return prev;
}

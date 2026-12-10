import { mergeProgress } from "./merge";
import type { ProgressState } from "./types";

/*
 * 계정 저장 충돌 규칙(서버가 쓰는 순수 함수). 클라이언트는 "마지막으로 본 계정 기록 버전(baseRevision)"과
 * 이 기기의 기록 전체를 보낸다.
 *
 * 1. 계정 기록이 아직 없다 → 보낸 기록을 그대로 저장한다.
 * 2. mode = "replace"(기록 지우기) → 보낸 기록으로 바꾼다.
 * 3. baseRevision이 지금 계정 기록 버전과 같다 → 이 기기가 최신을 보고 고친 것이므로 그대로 바꾼다.
 *    (북마크 해제·저장 지점 취소 같은 "지우기"도 반영된다)
 * 4. 다르다(다른 기기가 그 사이 저장했거나, 처음 로그인해 baseRevision이 없다) → 두 기록을 합친다(merge.ts).
 *    이때 한쪽에서 지운 항목은 다른 쪽에 남아 있으면 되살아난다. 학습 기록을 잃지 않는 쪽을 택한다.
 */

export interface StoredProgress {
  state: ProgressState;
  revision: number;
}

export interface WriteRequest {
  state: ProgressState;
  baseRevision: number | null;
  mode: "sync" | "replace";
}

export type WriteDecision = { kind: "replace" | "merge"; state: ProgressState };

export function decideWrite(stored: StoredProgress | null, req: WriteRequest): WriteDecision {
  if (stored === null || req.mode === "replace" || req.baseRevision === stored.revision) {
    return { kind: "replace", state: req.state };
  }
  return { kind: "merge", state: mergeProgress(stored.state, req.state) };
}

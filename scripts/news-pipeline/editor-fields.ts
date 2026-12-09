// 수동 제출의 에디터 필드(중요 표시·이미지)는 같은 사건의 다른 후보로 접히거나 중복 제거로 밀려도 사라지면 안 된다.
import type { Candidate } from "./types";

/** members에 있는 에디터 필드(중요 표시·이미지)를 대표 후보 rep에 없을 때만 옮긴다. 입력은 바꾸지 않는다. */
export function withEditorFields(rep: Candidate, members: readonly Candidate[]): Candidate {
  const others = members.filter((m) => m !== rep);
  const important = rep.important !== true && others.some((m) => m.important === true);
  const reasonFrom = rep.importantReason === undefined ? others.find((m) => m.importantReason !== undefined) : undefined;
  // imageUrl과 imageSource는 같은 후보에서 한 쌍으로 옮긴다.
  const imageFrom = rep.imageUrl === undefined ? others.find((m) => m.imageUrl !== undefined) : undefined;
  const extra = {
    ...(important ? { important: true } : {}),
    ...(reasonFrom?.importantReason ? { importantReason: reasonFrom.importantReason } : {}),
    ...(imageFrom?.imageUrl ? { imageUrl: imageFrom.imageUrl } : {}),
    ...(imageFrom?.imageSource ? { imageSource: imageFrom.imageSource } : {}),
  };
  return Object.keys(extra).length === 0 ? rep : { ...rep, ...extra };
}

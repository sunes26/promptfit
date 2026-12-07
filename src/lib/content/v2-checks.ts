import { checkLessonSections, type LessonMeta } from "./schema";

/** 규격 v2 강의 본문 검사(구획 순서는 schema.ts의 checkLessonSections, 여기는 부품 사용 규칙). */

export interface V2BodyMeta {
  isCard: boolean;
  lifeVersion: boolean;
  savePoints: readonly { id: string }[];
}

/** 본문 `<SavePoint id="…" />` 의 id 목록(나온 순서) */
export function extractSavePointIds(body: string): string[] {
  return [...body.matchAll(/<SavePoint\s+id=["']([^"']+)["']/g)].map((m) => m[1]);
}

/** 프런트매터 savePoints[].id 와 본문 `<SavePoint id>` 가 1:1인지 */
export function checkSavePoints(body: string, savePoints: readonly { id: string }[]): string[] {
  const inBody = extractSavePointIds(body);
  const declared = savePoints.map((p) => p.id);
  const errors: string[] = [];
  for (const id of declared) {
    if (!inBody.includes(id)) errors.push(`savePoints의 "${id}"가 본문 <SavePoint id="${id}" />에 없어요`);
  }
  for (const id of new Set(inBody)) {
    if (!declared.includes(id)) errors.push(`본문 <SavePoint id="${id}" />가 프런트매터 savePoints에 없어요`);
  }
  if (new Set(inBody).size !== inBody.length) errors.push("본문에서 같은 <SavePoint id>를 두 번 썼어요");
  return errors;
}

/** lifeVersion: true 이면 본문에 `<Variant who="life">`가 있어야 하고, 아니면 없어야 한다 */
export function checkLifeVersion(body: string, lifeVersion: boolean): string[] {
  const has = /<Variant\s+who=["']life["']/.test(body);
  if (lifeVersion && !has) return ['lifeVersion: true인데 본문에 <Variant who="life">가 없어요'];
  if (!lifeVersion && has) return ['본문에 <Variant who="life">가 있는데 lifeVersion이 true가 아니에요'];
  return [];
}

/** `<Stuck>`(막힐 때 상자)와 `<StuckLink />`(상시 링크)는 함께 있어야 한다 */
export function checkStuck(body: string): string[] {
  const box = /<Stuck>/.test(body);
  const link = /<StuckLink\b/.test(body);
  if (box && !link) return ["<Stuck>이 있는데 해 보기 안에 <StuckLink />가 없어요"];
  if (link && !box) return ["<StuckLink />가 있는데 <Stuck> 상자가 없어요"];
  return [];
}

function range(body: string, tag: string): [number, number] | undefined {
  const start = body.indexOf(`<${tag}>`);
  const end = body.indexOf(`</${tag}>`);
  return start >= 0 && end > start ? [start, end] : undefined;
}

function indexesOf(body: string, re: RegExp): number[] {
  return [...body.matchAll(re)].map((m) => m.index ?? -1);
}

/** 부품이 있어야 할 구획 안에 있는지: 개념·예시·스스로 점검은 <More>, 저장 지점·생활 버전·막힘 링크는 <Practice> */
export function checkPlacement(body: string): string[] {
  const errors: string[] = [];
  const more = range(body, "More");
  const practice = range(body, "Practice");
  const inside = (at: number, r: [number, number] | undefined) => r !== undefined && at > r[0] && at < r[1];
  const rules: readonly [string, RegExp, [number, number] | undefined, string][] = [
    ["Concept", /<Concept>/g, more, "<More>"],
    ["Example", /<Example>/g, more, "<More>"],
    ["SelfCheck", /<SelfCheck\b/g, more, "<More>"],
    ["SavePoint", /<SavePoint\b/g, practice, "<Practice>"],
    ["Variant", /<Variant\b/g, practice, "<Practice>"],
    ["StuckLink", /<StuckLink\b/g, practice, "<Practice>"],
  ];
  for (const [name, re, where, label] of rules) {
    if (indexesOf(body, re).some((at) => !inside(at, where))) errors.push(`<${name}>은 ${label} 안에서만 쓸 수 있어요`);
  }
  return errors;
}

/** v2 강의 본문 전체 검사. classic이면 구획 검사만 한다. */
export function checkV2Lesson(body: string, meta: Pick<LessonMeta, "layout"> & V2BodyMeta): string[] {
  const sections = checkLessonSections(body, meta.layout, { isCard: meta.isCard });
  if (meta.layout !== "v2") return sections;
  return [
    ...sections,
    ...checkPlacement(body),
    ...checkSavePoints(body, meta.savePoints),
    ...checkLifeVersion(body, meta.lifeVersion),
    ...checkStuck(body),
  ];
}

import "server-only";
import { readJson } from "./files";
import { factsFileSchema, type Fact, type FactPolicy, type FactsFile } from "./facts.schema";
import { validateFactRefs } from "./facts.refs";

export { extractFactRefs, extractFactTokenRefs, findUncheckableFactTags, validateFactRefs } from "./facts.refs";

const FACTS_REL = "facts/facts.json";
const TOKEN = /\{\{fact:([^}\s]+)\}\}/g;

let cache: { file: FactsFile; byId: Map<string, Fact> } | undefined;

function load() {
  if (!cache) {
    const file = readJson(FACTS_REL, factsFileSchema);
    cache = { file, byId: new Map(file.facts.map((f) => [f.id, f])) };
  }
  return cache;
}

export function getFacts(): readonly Fact[] {
  return load().file.facts;
}

export function getFactPolicy(): FactPolicy {
  return load().file.policy;
}

/** 없으면 undefined. 본문 렌더에는 쓰지 말고 requireFact를 쓴다. */
export function getFact(id: string): Fact | undefined {
  return load().byId.get(id);
}

/**
 * 본문·해설이 쓸 Fact를 돌려준다. 없는 id나 신뢰도 L이면 던진다(조용히 빈 값을 내지 않는다).
 * 빌드(프리렌더)와 테스트에서 바로 실패로 드러난다.
 */
export function requireFact(id: string): Fact {
  const [problem] = validateFactRefs([id], getFacts());
  if (problem) throw new Error(`Fact 참조 오류: ${problem.message} (content/${FACTS_REL})`);
  return load().byId.get(id) as Fact;
}

/** 퀴즈 해설 등 문자열의 `{{fact:id}}`를 Fact 값으로 바꾼다. 없는 id·신뢰도 L이면 던진다. 연결은 C5에서. */
export function resolveFactTokens(text: string): string {
  return text.replace(TOKEN, (_, id: string) => requireFact(id).value);
}

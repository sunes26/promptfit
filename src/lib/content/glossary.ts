import "server-only";
import { readJson } from "./files";
import { GLOSSARY_REL, glossaryFileSchema, type GlossaryFile, type GlossaryTerm } from "./glossary.schema";

export type { GlossaryFile, GlossaryTerm } from "./glossary.schema";

let cache: { file: GlossaryFile; byId: Map<string, GlossaryTerm> } | undefined;

function load() {
  if (!cache) {
    const file = readJson(GLOSSARY_REL, glossaryFileSchema);
    cache = { file, byId: new Map(file.terms.map((t) => [t.id, t])) };
  }
  return cache;
}

export function getGlossaryTerms(): readonly GlossaryTerm[] {
  return load().file.terms;
}

/** 용어 풀이를 마지막으로 점검한 날(YYYY-MM-DD) */
export function getGlossaryVerifiedAt(): string {
  return load().file.lastVerified;
}

export function getGlossaryTerm(id: string): GlossaryTerm | undefined {
  return load().byId.get(id);
}

/** 본문 렌더용. 없는 id면 던져 빌드·테스트에서 바로 드러나게 한다(조용히 빈 글을 내지 않는다). */
export function requireGlossaryTerm(id: string): GlossaryTerm {
  const term = getGlossaryTerm(id);
  if (!term) throw new Error(`용어 참조 오류: 없는 용어 id "${id}" (content/${GLOSSARY_REL})`);
  return term;
}

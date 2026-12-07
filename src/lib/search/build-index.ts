import "server-only";
import MiniSearch from "minisearch";
import { getGuides, getPrompts } from "@/lib/content";
import { z } from "zod";
import { isPublished, listMdx, readContent } from "@/lib/content/files";
import { lessonSchema } from "@/lib/content/schema";
import { SEARCH_OPTIONS, type SearchDoc } from "./options";
import { guidePath } from "@/lib/content/guide-groups";
import { catalogSearchDocs } from "./catalog-docs";

const EXCERPT_LENGTH = 600;
const looseSchema = z.object({}).loose();

/** MDX 본문에서 태그·마크다운 기호를 걷어내고 앞부분만 남긴다. */
export function excerptFromMdx(body: string, max: number = EXCERPT_LENGTH): string {
  const plain = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/[*_`~|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(plain).slice(0, max).join("");
}

function lessonDocs(): SearchDoc[] {
  return listMdx("courses").flatMap((rel) => {
    const { meta, body } = readContent(rel, lessonSchema);
    if (!isPublished(meta.status)) return [];
    return [
      {
        id: meta.id,
        type: "lesson" as const,
        title: meta.title,
        description: meta.description,
        tools: [...meta.tools],
        url: `/courses/${meta.course}/${meta.slug}`,
        text: excerptFromMdx(body),
        verified: meta.lastVerified,
      },
    ];
  });
}

/** 가이드·템플릿 로더는 본문을 내주지 않아 파일에서 다시 읽는다. rel은 확장자가 없다. */
function readBody(rel: string): string {
  return readContent(`${rel}.mdx`, looseSchema).body;
}

function guideDocs(): SearchDoc[] {
  return getGuides().map((g) => ({
    id: g.id,
    type: "guide" as const,
    title: g.title,
    description: g.description,
    tools: [...g.tools],
    url: guidePath(g),
    text: excerptFromMdx(readBody(g.rel)),
    verified: g.lastVerified,
  }));
}

function promptDocs(): SearchDoc[] {
  return getPrompts().map((p) => {
    const labels = new Map(p.variables.map((v) => [v.key, v.label]));
    const template = p.template.replace(/\{\{(\w+)\}\}/g, (_, k: string) => labels.get(k) ?? k);
    return {
      id: p.id,
      type: "prompt" as const,
      title: p.title,
      description: p.description,
      tools: [...p.tools],
      url: `/prompts/${p.slug}`,
      text: excerptFromMdx(`${template}\n${readBody(p.rel)}`),
      verified: p.lastVerified,
    };
  });
}

export function buildSearchDocs(): SearchDoc[] {
  return [...lessonDocs(), ...guideDocs(), ...promptDocs(), ...catalogSearchDocs()];
}

export function buildSearchIndex(docs: SearchDoc[] = buildSearchDocs()): MiniSearch<SearchDoc> {
  const index = new MiniSearch<SearchDoc>(SEARCH_OPTIONS);
  index.addAll(docs);
  return index;
}

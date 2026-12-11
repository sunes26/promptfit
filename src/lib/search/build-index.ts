import "server-only";
import MiniSearch from "minisearch";
import { lessonLabel } from "@/components/learn/lesson-label";
import { getGuides, getPrompts, getVisibleCourses } from "@/lib/content";
import { z } from "@/lib/zod";
import { getFact } from "@/lib/content/facts";
import { isPublished, listMdx, readContent } from "@/lib/content/files";
import { lessonSchema } from "@/lib/content/schema";
import { SEARCH_OPTIONS, type SearchDoc } from "./options";
import { guidePath } from "@/lib/content/guide-groups";
import { catalogSearchDocs } from "./catalog-docs";
import { excerptOf } from "./mdx-text";

const EXCERPT_LENGTH = 600;
/** 강의가 50개를 넘어 색인이 커지므로 강의 본문은 앞부분만 싣는다(제목·설명이 검색의 주된 근거). */
const LESSON_EXCERPT_LENGTH = 150;
const looseSchema = z.object({}).loose();

const factValue = (id: string): string | undefined => getFact(id)?.value;

/** MDX 본문에서 태그·마크다운 기호를 걷어내고 앞부분만 남긴다. `<Fact>`는 값 글자로 바꾼다. */
export function excerptFromMdx(body: string, max: number = EXCERPT_LENGTH): string {
  return excerptOf(body, max, factValue);
}

function lessonDocs(): SearchDoc[] {
  // 숨김 코스의 강의와 다른 강의에 합쳐진 강의(mergedInto)는 색인하지 않는다.
  const visible = new Set(getVisibleCourses().map((c) => c.slug));
  return listMdx("courses").flatMap((rel) => {
    const { meta, body } = readContent(rel, lessonSchema);
    if (!visible.has(meta.course) || meta.mergedInto || !isPublished(meta.status)) return [];
    return [
      {
        id: meta.id,
        type: "lesson" as const,
        // 선택 모듈은 결과에서 "선택 M1 제목"으로 보여 핵심 강의와 헷갈리지 않게 한다.
        title: meta.track === "optional" ? `${lessonLabel(meta)} ${meta.title}` : meta.title,
        description: meta.description,
        tools: [...meta.tools],
        url: `/courses/${meta.course}/${meta.slug}`,
        text: excerptFromMdx(body, LESSON_EXCERPT_LENGTH),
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

/**
 * 템플릿은 수가 늘어날수록 색인이 커진다. 템플릿 문장은 점검·형식 지시가 대부분이라 검색 근거가 약하므로,
 * 빈칸 이름과 본문("언제 쓰나요"부터) 앞부분만 싣는다. 제목·설명이 검색의 주된 근거다.
 */
const PROMPT_EXCERPT_LENGTH = 200;

function promptDocs(): SearchDoc[] {
  return getPrompts().map((p) => {
    const labels = p.variables.map((v) => v.label).join(" ");
    return {
      id: p.id,
      type: "prompt" as const,
      title: p.title,
      description: p.description,
      tools: [...p.tools],
      url: `/prompts/${p.slug}`,
      text: `${labels} ${excerptFromMdx(readBody(p.rel), PROMPT_EXCERPT_LENGTH)}`.trim(),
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

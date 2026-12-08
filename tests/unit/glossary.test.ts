import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { GET as llms } from "@/app/llms.txt/route";
import { getAllCourses } from "@/lib/content";
import { listMdx, readContent } from "@/lib/content/files";
import { getGlossaryTerm, getGlossaryTerms, requireGlossaryTerm } from "@/lib/content/glossary";
import {
  extractTermRefs,
  findGlossaryRefProblems,
  findRepeatedTermRefs,
  findUncheckableTermTags,
  findUnknownTermRefs,
} from "@/lib/content/glossary.refs";
import { glossaryFileSchema, glossaryTermSchema } from "@/lib/content/glossary.schema";
import { lessonSchema } from "@/lib/content/schema";
import { absoluteUrl } from "@/lib/seo/jsonld";

const lessons = listMdx("courses").map((rel) => readContent(rel, lessonSchema));
const terms = getGlossaryTerms();

const term = (over: Partial<Record<string, string>> = {}) => ({
  id: "token",
  plain: "글자 조각",
  term: "토큰",
  firstLesson: "beginner-01",
  body: "AI가 글을 읽을 때 쪼개는 조각이에요. 한도도 이 조각 수로 정해져요.",
  ...over,
});

describe("용어 사전 데이터", () => {
  it("design §4-1의 15개 용어로 시작해 그 뒤로 늘어난다", () => {
    expect(terms.length).toBeGreaterThanOrEqual(15);
    for (const id of ["prompt", "hallucination", "token", "context-window", "api-key", "p95", "hook"]) {
      expect(getGlossaryTerm(id)).toBeDefined();
    }
  });

  it("firstLesson의 코스는 실제로 있는 코스다(원고가 없는 강은 미리 가리킬 수 있다)", () => {
    const problems = findGlossaryRefProblems(terms, {
      lessons: lessons.map((l) => ({ id: l.meta.id, legacyIds: l.meta.legacyIds })),
      courseSlugs: getAllCourses().map((c) => c.slug),
    });
    expect(problems).toEqual([]);
  });

  it.runIf(process.env.GLOSSARY_STRICT === "1")("GLOSSARY_STRICT=1: firstLesson이 모두 실제 강의다", () => {
    const problems = findGlossaryRefProblems(terms, {
      lessons: lessons.map((l) => ({ id: l.meta.id, legacyIds: l.meta.legacyIds })),
      courseSlugs: getAllCourses().map((c) => c.slug),
      strict: true,
    });
    expect(problems.map((p) => p.message)).toEqual([]);
  });

  it("없는 id는 requireGlossaryTerm이 던진다", () => {
    expect(requireGlossaryTerm("token").plain).toBe("글자 조각");
    expect(() => requireGlossaryTerm("nope")).toThrow(/없는 용어 id/);
  });
});

describe("용어 사전 스키마", () => {
  it("id·쉬운 말·전문 용어가 겹치면 거부한다", () => {
    const dup = {
      lastVerified: "2026-12-07",
      terms: [term(), term({ plain: "다른 말", term: "다른 용어" })],
    };
    expect(glossaryFileSchema.safeParse(dup).success).toBe(false);
    const dupPlain = { lastVerified: "2026-12-07", terms: [term(), term({ id: "t2", term: "다른 용어" })] };
    expect(glossaryFileSchema.safeParse(dupPlain).success).toBe(false);
  });

  it("id 모양·풀이 길이·강의 id 모양을 검사한다", () => {
    expect(glossaryTermSchema.safeParse(term()).success).toBe(true);
    expect(glossaryTermSchema.safeParse(term({ id: "Token" })).success).toBe(false);
    expect(glossaryTermSchema.safeParse(term({ body: "짧아요" })).success).toBe(false);
    expect(glossaryTermSchema.safeParse(term({ firstLesson: "2" })).success).toBe(false);
  });

  it("날짜가 YYYY-MM-DD가 아니면 거부한다", () => {
    expect(glossaryFileSchema.safeParse({ lastVerified: "어제", terms: [term()] }).success).toBe(false);
  });
});

describe("본문 <Term> 참조 검사", () => {
  const body = [
    '처음 <Term id="token">글자 조각</Term>을 말하고 <Term id="prompt" />도 써요.',
    '`<Term id="hook">` 는 코드 예시라 세지 않아요.',
    '```mdx\n<Term id="p95">x</Term>\n```',
  ].join("\n");

  it("등장 순서대로 id를 뽑고 코드 안 예시는 세지 않는다", () => {
    expect(extractTermRefs(body)).toEqual(["token", "prompt"]);
  });

  it("없는 id와 같은 강의 중복 감싸기를 찾는다", () => {
    expect(findUnknownTermRefs(["token", "zzz", "zzz"], terms)).toEqual(["zzz"]);
    expect(findRepeatedTermRefs('<Term id="token">a</Term> <Term id="token">b</Term>')).toEqual(["token"]);
    expect(findRepeatedTermRefs(body)).toEqual([]);
  });

  it("id를 문자열로 쓰지 않은 태그는 검사할 수 없어 걸러낸다", () => {
    expect(findUncheckableTermTags("<Term id={x}>a</Term> <Term>b</Term>")).toHaveLength(2);
    expect(findUncheckableTermTags(body)).toEqual([]);
  });

  it("firstLesson의 코스가 없으면 문제로 돌려준다(strict면 강의도 확인, 옛 id도 인정)", () => {
    const opts = { lessons: [{ id: "beginner-11", legacyIds: ["beginner-03"] }], courseSlugs: ["beginner"] };
    expect(findGlossaryRefProblems([{ id: "a", firstLesson: "ghost-01" }], opts)[0]?.reason).toBe(
      "unknown-course",
    );
    expect(findGlossaryRefProblems([{ id: "a", firstLesson: "beginner-99" }], opts)).toEqual([]);
    expect(
      findGlossaryRefProblems([{ id: "a", firstLesson: "beginner-99" }], { ...opts, strict: true })[0]
        ?.reason,
    ).toBe("unknown-lesson");
    expect(
      findGlossaryRefProblems([{ id: "a", firstLesson: "beginner-03" }], { ...opts, strict: true }),
    ).toEqual([]);
  });
});

describe("모든 원고의 <Term> 사용", () => {
  it.each(lessons.map((l) => [l.rel, l] as const))(
    "강의 %s: 없는 용어·중복 감싸기·검사 불가 태그가 없다",
    (_rel, l) => {
      expect(findUncheckableTermTags(l.body)).toEqual([]);
      expect(findUnknownTermRefs(extractTermRefs(l.body), terms)).toEqual([]);
      expect(findRepeatedTermRefs(l.body)).toEqual([]);
    },
  );
});

describe("색인", () => {
  it("사이트맵과 llms.txt에 /glossary가 있다", async () => {
    expect(sitemap().map((e) => e.url)).toContain(absoluteUrl("/glossary"));
    expect(await llms().text()).toContain(`](${absoluteUrl("/glossary")})`);
  });
});

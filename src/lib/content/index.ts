import "server-only";
import GithubSlugger from "github-slugger";
import { z } from "zod";
import { listMdx, readContent, readJson, isPublished } from "./files";
import {
  courseSchema,
  guideSchema,
  lessonSchema,
  promptSchema,
  type CourseMeta,
  type GuideMeta,
  type LessonMeta,
  type PromptMeta,
} from "./schema";
import { GUIDE_GROUPS, isGuideGroup, type GuideGroupId } from "./guide-groups";

export type { CourseMeta, GuideMeta, LessonMeta, PromptMeta, Tool } from "./schema";
export type { GuideGroupId } from "./guide-groups";

/** 클라이언트로 보내도 되는 퀴즈 문항(정답·해설 제외). */
export interface PublicQuizQuestion {
  id: string;
  question: string;
  options: { id: string; text: string }[];
}

export type PublicLesson = Omit<LessonMeta, "quiz"> & { quiz: PublicQuizQuestion[]; rel: string };
export interface Heading {
  id: string;
  text: string;
  level: 2 | 3;
}

function stripQuiz(meta: LessonMeta): Omit<LessonMeta, "quiz"> & { quiz: PublicQuizQuestion[] } {
  return {
    ...meta,
    quiz: meta.quiz.map((q) => ({
      id: q.id,
      question: q.question,
      options: q.options.map((o) => ({ ...o })),
    })),
  };
}

/* ---------- 코스 ---------- */

export function getCourses(): CourseMeta[] {
  return readJson("courses/courses.json", z.array(courseSchema));
}

export function getCourse(slug: string): CourseMeta | undefined {
  return getCourses().find((c) => c.slug === slug);
}

/* ---------- 강의 ---------- */

function allLessonFiles() {
  return listMdx("courses").map((rel) => readContent(rel, lessonSchema));
}

export function getLessons(course?: string): PublicLesson[] {
  return allLessonFiles()
    .filter((f) => isPublished(f.meta.status) && (!course || f.meta.course === course))
    .sort((a, b) => a.meta.order - b.meta.order)
    .map((f) => ({ ...stripQuiz(f.meta), rel: f.rel }));
}

export function getLesson(course: string, slug: string): PublicLesson | undefined {
  return getLessons(course).find((l) => l.slug === slug);
}

/* ---------- 가이드 ---------- */

export type GuideEntry = GuideMeta & { rel: string; group: GuideGroupId; headings: Heading[] };

/**
 * content/guides/<묶음>/<slug>.mdx 의 <묶음> 부분. 모르는 폴더면 빌드를 멈춘다.
 * 도구 폴더(basics가 아닌 묶음)의 글은 그 도구를 tools에 가져야 한다.
 */
function groupOf(rel: string, tools: readonly string[]): GuideGroupId {
  const folder = rel.split("/")[1] ?? "";
  if (!isGuideGroup(folder)) {
    throw new Error(`가이드 폴더 이름이 잘못됐어요: ${rel} (쓸 수 있는 폴더: ${GUIDE_GROUPS.join(", ")})`);
  }
  if (folder !== "basics" && !tools.includes(folder)) {
    throw new Error(`${rel}: ${folder} 폴더의 가이드인데 tools에 ${folder}가 없어요`);
  }
  return folder;
}

export function getGuides(group?: GuideGroupId): GuideEntry[] {
  return listMdx("guides")
    .map((rel) => readContent(rel, guideSchema))
    .filter((f) => isPublished(f.meta.status))
    .map((f) => ({
      ...f.meta,
      rel: f.rel,
      group: groupOf(f.rel, f.meta.tools),
      headings: extractHeadings(f.body),
    }))
    .filter((g) => !group || g.group === group)
    .sort((a, b) => (a.lastVerified < b.lastVerified ? 1 : -1));
}

export function getGuide(group: string, slug: string): GuideEntry | undefined {
  return getGuides().find((g) => g.group === group && g.slug === slug);
}

/* ---------- 템플릿 ---------- */

export type PromptEntry = PromptMeta & { rel: string };

export function getPrompts(): PromptEntry[] {
  return listMdx("prompts")
    .map((rel) => readContent(rel, promptSchema))
    .filter((f) => isPublished(f.meta.status))
    .map((f) => ({ ...f.meta, rel: f.rel }))
    .sort((a, b) => a.title.localeCompare(b.title, "ko"));
}

export function getPrompt(slug: string): PromptEntry | undefined {
  return getPrompts().find((p) => p.slug === slug);
}

/* ---------- 목차 ---------- */

/** rehype-slug와 같은 규칙(github-slugger)으로 h2/h3 id를 만든다. */
export function extractHeadings(body: string): Heading[] {
  const slugger = new GithubSlugger();
  const out: Heading[] = [];
  let inFence = false;
  for (const line of body.split(/\r?\n/)) {
    if (/^```/.test(line.trim())) inFence = !inFence;
    if (inFence) continue;
    const m = /^(##|###)\s+(.+?)\s*#*$/.exec(line);
    if (!m) continue;
    const text = m[2].replace(/[*_`]/g, "").trim();
    out.push({ id: slugger.slug(text), text, level: m[1].length === 2 ? 2 : 3 });
  }
  return out;
}

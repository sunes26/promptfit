import "server-only";
import GithubSlugger from "github-slugger";
import { isPublished, listCourseFiles, listMdx, readContent, readJson } from "./files";
import {
  courseSchema,
  guideSchema,
  lessonSchema,
  promptSchema,
  type CourseMeta,
  type GuideMeta,
  type LessonMeta,
  type PromptMeta,
  isCourseVisible,
  sortCourses,
} from "./schema";
import type { PublicQuizQuestion } from "./quiz-types";
import { GUIDE_GROUPS, isGuideGroup, type GuideGroupId } from "./guide-groups";
import { memoizeInProduction } from "./memo";

export type { CourseMeta, GuideMeta, LessonMeta, PromptMeta, Tool } from "./schema";
export type { GuideGroupId } from "./guide-groups";

export type { PublicQuizQuestion } from "./quiz-types";

export type PublicLesson = Omit<LessonMeta, "quiz"> & { quiz: PublicQuizQuestion[]; rel: string };
export interface Heading {
  id: string;
  text: string;
  level: 2 | 3;
}

/** 정답·해설·체크 요소·모범답안은 빼고 화면에 필요한 것만 남긴다. */
function stripQuiz(meta: LessonMeta): Omit<LessonMeta, "quiz"> & { quiz: PublicQuizQuestion[] } {
  return {
    ...meta,
    quiz: meta.quiz.map((q): PublicQuizQuestion =>
      q.type === "open"
        ? { id: q.id, type: "open", question: q.question, choices: q.choices.map((o) => ({ ...o })) }
        : {
            id: q.id,
            type: "choice",
            question: q.question,
            options: q.options.map((o) => ({ ...o })),
            ...(q.reviewOf ? { reviewOf: q.reviewOf } : {}),
          },
    ),
  };
}

/* ---------- 코스 ---------- */

/**
 * content/courses/<코스>/course.json 을 모두 읽는다(숨김 코스 포함, COURSE_ORDER 순).
 * 사이트에 보이는 곳에서는 getVisibleCourses()/getCourse()를 쓴다. 이 함수는 검증·도구용이다.
 */
export const getAllCourses: () => CourseMeta[] = memoizeInProduction(() => {
  const courses = listCourseFiles().map((rel) => {
    const course = readJson(rel, courseSchema);
    const folder = rel.split("/")[1];
    if (course.slug !== folder) {
      throw new Error(`코스 폴더 이름과 slug가 달라요: content/${rel} (폴더 ${folder}, slug ${course.slug})`);
    }
    return course;
  });
  const ids = courses.map((c) => c.id);
  if (new Set(ids).size !== ids.length) throw new Error(`코스 id가 겹쳐요: ${ids.join(", ")}`);
  return sortCourses(courses);
});

/** 목록·사이트맵·llms·검색·다음 코스 링크에 나와도 되는 코스(숨김 제외). */
export function getVisibleCourses(): CourseMeta[] {
  return getAllCourses().filter(isCourseVisible);
}

/** 숨김 코스는 없는 코스로 취급한다(직접 주소도 404). */
export function getCourse(slug: string): CourseMeta | undefined {
  return getVisibleCourses().find((c) => c.slug === slug);
}

/* ---------- 강의 ---------- */

// 강의 MDX 54개를 호출마다 다시 파싱하면 정적 생성 때 O(페이지 수 × 파일 수)가 된다(운영에서만 한 번 파싱).
const allLessonFiles = memoizeInProduction(() =>
  listMdx("courses").map((rel) => readContent(rel, lessonSchema)),
);

/**
 * 숨김 코스의 강의와 다른 강의에 합쳐진 강의(mergedInto)는 어디에도 나오지 않는다(검색·사이트맵·llms가 이 함수를 거친다).
 * 합쳐진 강의의 옛 주소는 next.config.ts의 308 이동이 새 강의로 보낸다(merged-redirects.ts).
 */
export function getLessons(course?: string): PublicLesson[] {
  const visible = new Set(getVisibleCourses().map((c) => c.slug));
  return allLessonFiles()
    .filter(
      (f) =>
        visible.has(f.meta.course) &&
        !f.meta.mergedInto &&
        isPublished(f.meta.status) &&
        (!course || f.meta.course === course),
    )
    .sort((a, b) => a.meta.order - b.meta.order)
    .map((f) => ({ ...stripQuiz(f.meta), rel: f.rel }));
}

// 퀴즈 채점은 요청마다 불린다. 공개 강의 id 집합과 id→퀴즈 맵을 한 번만 만들어 두고(복사 없이) 읽기만 한다.
const publicLessonIds = memoizeInProduction(() => new Set(getLessons().map((l) => l.id)), { clone: false });
const quizByLessonId = memoizeInProduction(
  () => new Map(allLessonFiles().map((f) => [f.meta.id, f.meta.quiz] as const)),
  { clone: false },
);

/**
 * 공개된 강의(숨김 코스·draft·합쳐진 강 제외)의 정답 포함 퀴즈. 비공개 강의의 정답이 id 추측으로 새지 않게 공개 여부를 먼저 본다.
 * 반환값은 공유된 원본이라 호출자가 고치면 안 된다(채점 모듈은 읽기만 한다). 서버 전용.
 */
export function getLessonQuiz(lessonId: string): LessonMeta["quiz"] | undefined {
  if (!publicLessonIds().has(lessonId)) return undefined;
  return quizByLessonId().get(lessonId);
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

const allGuides = memoizeInProduction((): GuideEntry[] =>
  listMdx("guides")
    .map((rel) => readContent(rel, guideSchema))
    .filter((f) => isPublished(f.meta.status))
    .map((f) => ({
      ...f.meta,
      rel: f.rel,
      group: groupOf(f.rel, f.meta.tools),
      headings: extractHeadings(f.body),
    }))
    .sort((a, b) => (a.lastVerified < b.lastVerified ? 1 : -1)),
);

export function getGuides(group?: GuideGroupId): GuideEntry[] {
  return allGuides().filter((g) => !group || g.group === group);
}

export function getGuide(group: string, slug: string): GuideEntry | undefined {
  return getGuides().find((g) => g.group === group && g.slug === slug);
}

/* ---------- 템플릿 ---------- */

export type PromptEntry = PromptMeta & { rel: string };

export const getPrompts: () => PromptEntry[] = memoizeInProduction(() =>
  listMdx("prompts")
    .map((rel) => readContent(rel, promptSchema))
    .filter((f) => isPublished(f.meta.status))
    .map((f) => ({ ...f.meta, rel: f.rel }))
    .sort((a, b) => a.title.localeCompare(b.title, "ko")),
);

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

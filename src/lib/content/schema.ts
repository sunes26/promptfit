import { z } from "@/lib/zod";

/** 콘텐츠 규격 v2 — content/README.md와 함께 고친다. */

export const TOOLS = ["chatgpt", "claude", "gemini", "etc"] as const;
export const LEVELS = ["초급", "중급", "고급", "전문가"] as const;
export const COURSE_VISIBILITIES = ["public", "hidden"] as const;
export const LESSON_LAYOUTS = ["classic", "v2"] as const;
export const LESSON_TRACKS = ["core", "optional"] as const;
export const NEEDS_PAID = ["none", "optional", "required"] as const;

/** 코스 표시 순서. 목록에 없는 코스는 이 뒤에 slug 순으로 붙는다. */
export const COURSE_ORDER = ["beginner", "intermediate", "advanced", "expert"] as const;

/** 선택 트랙 강의의 order는 이 값부터 시작한다(M1 → 101). 코어는 1..100. */
export const OPTIONAL_ORDER_START = 101;

/** 강의 slug로 쓸 수 없는 값. 같은 이름의 정적 경로(/courses/<코스>/<예약어>)가 강의를 가린다. */
export const RESERVED_LESSON_SLUGS = ["all", "complete", "experienced", "diagnostic"] as const;

/** 강의 분량 상한(분). 첫 분기 뒤 조정할 제안값이라 한 곳에 모은다. */
export const LESSON_LIMITS = { cardMinutes: 7, practiceLessonMinutes: 25 } as const;
export const STATUSES = ["draft", "review", "approved"] as const;

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug는 영문 소문자·숫자·하이픈만 써요");
const isoDate = z
  .union([z.string(), z.date()])
  .transform((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v))
  .pipe(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "날짜는 YYYY-MM-DD"));

export const baseSchema = z.object({
  id: z.string().min(3),
  slug,
  title: z.string().min(2).max(80),
  description: z.string().min(20).max(200),
  tools: z.array(z.enum(TOOLS)).min(1),
  level: z.enum(LEVELS),
  lastVerified: isoDate,
  status: z.enum(STATUSES),
});

/** 문제·보기는 화면에 그대로 나가므로 {{fact:}} 토큰(채점 응답에서만 치환)을 쓸 수 없다. */
const noFactToken = (text: string): boolean => !/\{\{\s*fact:/.test(text);
const FACT_TOKEN_MESSAGE = "문제·보기에는 {{fact:}}를 쓸 수 없어요 (해설·모범답안에만 써요)";

const quizOptionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1).refine(noFactToken, { message: FACT_TOKEN_MESSAGE }),
});

const quizQuestionText = z.string().min(4).refine(noFactToken, { message: FACT_TOKEN_MESSAGE });

/** 객관식. 규격 v1 문항은 type이 없고, 읽을 때 "choice"로 채운다. */
const choiceQuizSchema = z
  .object({
    type: z.literal("choice"),
    id: z.string().min(1),
    question: quizQuestionText,
    options: z.array(quizOptionSchema).min(2).max(5),
    answerId: z.string().min(1),
    explanation: z.string().min(5),
    /** 이전 강의 문항을 되묻는 복습(누적) 문항이면 그 강의 id. 같은 코스의 앞 order 강의여야 한다. */
    reviewOf: z.string().min(1).optional(),
  })
  .refine((q) => q.options.some((o) => o.id === q.answerId), {
    message: "answerId가 보기 id 중에 없어요",
  })
  .refine((q) => new Set(q.options.map((o) => o.id)).size === q.options.length, {
    message: "보기 id가 겹쳐요",
  });

/**
 * 서술·수정형(v2 전용). 정답이 열려 있어 정오 판정은 하지 않는다.
 * checks = 자가 점검용 "반드시 들어갈 요소" 2~3개, modelAnswers = 모범답안 2개 이상.
 * choices = "보기에서 골라도 돼요"용 선택지(정답 없음). checks·modelAnswers는 서버만 읽는다.
 */
const openQuizSchema = z
  .object({
    type: z.literal("open"),
    id: z.string().min(1),
    question: quizQuestionText,
    choices: z.array(quizOptionSchema).max(4).default([]),
    checks: z.array(z.string().min(2)).min(2).max(3),
    modelAnswers: z.array(z.string().min(2)).min(2).max(4),
    explanation: z.string().min(5).optional(),
  })
  .refine((q) => new Set(q.choices.map((o) => o.id)).size === q.choices.length, {
    message: "보기 id가 겹쳐요",
  });

export const quizQuestionSchema = z.preprocess(
  (v) => (typeof v === "object" && v !== null && !Array.isArray(v) && !("type" in v) ? { ...v, type: "choice" } : v),
  z.discriminatedUnion("type", [choiceQuizSchema, openQuizSchema]),
);

const lessonSavePointSchema = z.object({ id: slug, label: z.string().min(1) });

export const lessonSchema = baseSchema
  .extend({
    course: slug,
    order: z.number().int().min(1),
    minutes: z.number().int().min(1).max(60),
    outcomes: z.array(z.string().min(2)).min(1).max(5),
    videoId: z.string().optional(),
    // classic은 2~3문항, v2는 3~5문항(아래 superRefine에서 layout별로 검사)
    quiz: z.array(quizQuestionSchema).min(2).max(5),
    // ---- 규격 v2에서 추가된 필드. 모두 기본값이 있어 기존 원고는 그대로 통과한다 ----
    /** 본문 구획 규칙. v2 레이아웃이 모두 옮겨지면 마지막 청크에서 제거한다. */
    layout: z.enum(LESSON_LAYOUTS).default("classic"),
    track: z.enum(LESSON_TRACKS).default("core"),
    /** 표시 번호("0", "M1", "E0"). 없으면 order를 쓴다. */
    code: z.string().min(1).optional(),
    readMinutes: z.number().int().min(0).max(30).optional(),
    practiceMinutes: z.number().int().min(0).max(40).optional(),
    isCard: z.boolean().default(false),
    safetyCard: z.boolean().default(false),
    savePoints: z.array(lessonSavePointSchema).max(4).default([]),
    needsPaid: z.enum(NEEDS_PAID).default("none"),
    freeAlternative: z.string().min(1).optional(),
    prereq: z.array(z.string().min(1)).default([]),
    legacyIds: z.array(z.string().min(1)).default([]),
    mergedInto: slug.optional(),
    lifeVersion: z.boolean().default(false),
  })
  .superRefine((l, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });

    if ((RESERVED_LESSON_SLUGS as readonly string[]).includes(l.slug)) {
      issue("slug", `slug "${l.slug}"는 예약어라 쓸 수 없어요 (${RESERVED_LESSON_SLUGS.join(", ")})`);
    }
    if (l.track === "optional" && l.order < OPTIONAL_ORDER_START) {
      issue("order", `선택 트랙 강의의 order는 ${OPTIONAL_ORDER_START} 이상이에요`);
    }
    if (l.track === "core" && l.order >= OPTIONAL_ORDER_START) {
      issue("order", `코어 강의의 order는 ${OPTIONAL_ORDER_START - 1} 이하예요`);
    }
    if (l.needsPaid !== "none" && !l.freeAlternative) {
      issue("freeAlternative", "유료가 필요한 강의는 freeAlternative(무료 대체 방법)가 있어야 해요");
    }
    if (l.isCard && l.minutes > LESSON_LIMITS.cardMinutes) {
      issue("minutes", `카드는 ${LESSON_LIMITS.cardMinutes}분 이하여야 해요`);
    }
    if (new Set(l.savePoints.map((p) => p.id)).size !== l.savePoints.length) {
      issue("savePoints", "저장 지점 id가 겹쳐요");
    }

    if (new Set(l.quiz.map((q) => q.id)).size !== l.quiz.length) {
      issue("quiz", "퀴즈 문항 id가 겹쳐요");
    }
    for (const q of l.quiz) {
      if (q.type === "choice" && q.reviewOf === l.id) issue("quiz", `${q.id}: reviewOf가 자기 자신이에요`);
    }

    if (l.layout === "classic") {
      if (l.quiz.some((q) => q.type === "open")) {
        issue("quiz", "서술·수정형(type: open) 문항은 v2 강의에서만 쓸 수 있어요");
      }
      if (l.quiz.length > 3) issue("quiz", "classic 강의의 퀴즈는 2~3문항이에요");
      return;
    }
    // layout: v2
    if (l.quiz.length < 3) issue("quiz", "v2 강의의 퀴즈는 3~5문항이에요");
    if (!l.quiz.some((q) => q.type === "choice")) {
      issue("quiz", "v2 강의의 퀴즈에는 객관식(choice)이 1문항 이상 있어야 해요");
    }
    if (l.readMinutes === undefined) issue("readMinutes", "v2 강의에는 readMinutes가 필요해요");
    if (l.practiceMinutes === undefined) issue("practiceMinutes", "v2 강의에는 practiceMinutes가 필요해요");
    if (l.readMinutes !== undefined && l.practiceMinutes !== undefined) {
      if (l.minutes !== l.readMinutes + l.practiceMinutes) {
        issue("minutes", "minutes는 readMinutes + practiceMinutes와 같아야 해요");
      }
      if (l.practiceMinutes > 0 && l.minutes > LESSON_LIMITS.practiceLessonMinutes) {
        issue("minutes", `실습이 있는 강의는 ${LESSON_LIMITS.practiceLessonMinutes}분 이하여야 해요`);
      }
    }
  });

export const guideSchema = baseSchema.extend({
  category: z.string().min(2),
  audience: z.object({
    who: z.string().min(2),
    prepare: z.string().min(2),
    time: z.string().min(2),
  }),
});

// strict: YAML 흐름 표기 { placeholder: a, b }에서 따옴표 없는 쉼표는 placeholder를 "a"로 자르고
// "b"를 알 수 없는 키로 만든다. 모르는 키를 거부해 잘린 예시가 조용히 배포되지 않게 한다.
const variableSchema = z.strictObject(
  {
    key: z.string().regex(/^[a-z][a-zA-Z0-9]*$/),
    label: z.string().min(1),
    placeholder: z.string().min(1),
    required: z.boolean().default(true),
  },
  { error: "변수에 모르는 키가 있어요. placeholder에 쉼표가 있으면 큰따옴표로 감싸 주세요" },
);

export const promptSchema = baseSchema
  .extend({
    category: z.string().min(2),
    template: z.string().min(10),
    variables: z.array(variableSchema).max(8).default([]),
  })
  .superRefine((p, ctx) => {
    const inTemplate = new Set([...p.template.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]));
    const declared = new Set(p.variables.map((v) => v.key));
    for (const k of inTemplate) {
      if (!declared.has(k)) ctx.addIssue({ code: "custom", message: `template의 {{${k}}}가 variables에 없어요` });
    }
    for (const k of declared) {
      if (!inTemplate.has(k)) ctx.addIssue({ code: "custom", message: `variables의 ${k}가 template에 없어요` });
    }
  });

const outlineItemSchema = z.object({
  order: z.number().int().min(1),
  title: z.string().min(2),
  goal: z.string().min(2),
  minutes: z.number().int().min(1),
  quizCount: z.number().int().min(0).max(5),
  // ---- 규격 v2에서 추가된 필드(기본값 있음) ----
  // 없으면 track = core, isCard = false로 읽는다(기본값을 채우지 않아 기존 CourseMeta 값이 그대로 유효하다).
  track: z.enum(LESSON_TRACKS).optional(),
  code: z.string().min(1).optional(),
  isCard: z.boolean().optional(),
  readMinutes: z.number().int().min(0).optional(),
  practiceMinutes: z.number().int().min(0).optional(),
});

export const courseSchema = z
  .object({
    id: slug,
    slug,
    level: z.enum(LEVELS),
    title: z.string().min(2),
    status: z.enum(["open", "coming-soon"]),
    /** hidden이면 목록·사이트맵·llms·검색·다음 코스 링크에서 빠지고 직접 주소도 404다. */
    visibility: z.enum(COURSE_VISIBILITIES).default("public"),
    summary: z.string().min(10),
    description: z.string().min(10),
    outcomes: z.array(z.object({ title: z.string(), detail: z.string() })).min(1),
    outline: z.array(outlineItemSchema).min(1),
    next: slug.nullable(),
  })
  .superRefine((c, ctx) => {
    if (c.visibility === "hidden" && c.status === "open") {
      ctx.addIssue({ code: "custom", path: ["status"], message: "hidden 코스는 아직 open으로 둘 수 없어요 (coming-soon 유지)" });
    }
    if (c.next === c.slug) {
      ctx.addIssue({ code: "custom", path: ["next"], message: "next가 자기 자신이에요" });
    }
    if (new Set(c.outline.map((o) => o.order)).size !== c.outline.length) {
      ctx.addIssue({ code: "custom", path: ["outline"], message: "outline의 order가 겹쳐요" });
    }
  });

export type Tool = (typeof TOOLS)[number];
export type Level = (typeof LEVELS)[number];
export type LessonMeta = z.infer<typeof lessonSchema>;
export type GuideMeta = z.infer<typeof guideSchema>;
export type PromptMeta = z.infer<typeof promptSchema>;
export type CourseMeta = z.infer<typeof courseSchema>;
export type LessonLayout = (typeof LESSON_LAYOUTS)[number];

/** 공개 목록에 노출해도 되는 코스인가. hidden은 어디에도 나오지 않는다. */
export function isCourseVisible(course: Pick<CourseMeta, "visibility">): boolean {
  return course.visibility !== "hidden";
}

/** COURSE_ORDER 순서로 정렬한 새 배열. 모르는 코스는 slug 순으로 맨 뒤. */
export function sortCourses<T extends Pick<CourseMeta, "slug">>(courses: readonly T[]): T[] {
  const rank = (slug: string): number => {
    const i = (COURSE_ORDER as readonly string[]).indexOf(slug);
    return i < 0 ? COURSE_ORDER.length : i;
  };
  return [...courses].sort((a, b) => rank(a.slug) - rank(b.slug) || a.slug.localeCompare(b.slug));
}
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;
export type ChoiceQuizQuestion = z.infer<typeof choiceQuizSchema>;
export type OpenQuizQuestion = z.infer<typeof openQuizSchema>;

interface ReviewCheckLesson {
  id: string;
  course: string;
  order: number;
  quiz: readonly { id: string; reviewOf?: string }[];
}

/** reviewOf가 같은 코스의 앞 order 강의를 가리키는지 검사한다(강의 간 검사라 lessonSchema 밖). */
export function checkReviewOf(lessons: readonly ReviewCheckLesson[]): string[] {
  const byId = new Map(lessons.map((l) => [l.id, l]));
  return lessons.flatMap((l) =>
    l.quiz.flatMap((q) => {
      if (q.reviewOf === undefined) return [];
      const target = byId.get(q.reviewOf);
      const where = `${l.id} ${q.id}: reviewOf "${q.reviewOf}"`;
      if (!target) return [`${where} 강의가 없어요`];
      if (target.course !== l.course) return [`${where}는 다른 코스의 강의예요`];
      if (target.order >= l.order) return [`${where}는 앞 순서의 강의가 아니에요`];
      return [];
    }),
  );
}

function sectionTags(body: string, names: readonly string[]): string[] {
  const re = new RegExp(`<(${names.join("|")})>`, "g");
  return [...body.matchAll(re)].map((m) => m[1]);
}

function checkClosingTags(body: string, tags: readonly string[]): string[] {
  return tags.filter((tag) => !body.includes(`</${tag}>`)).map((tag) => `</${tag}> 닫는 태그가 없어요`);
}

/**
 * 강의 본문 구획 검사.
 * - classic: <Concept> → <Example> → <Practice> 순서로 정확히 한 번씩.
 * - v2: <Today> → <Practice> → <Check> 순서로 한 번씩, <More>·<Stuck>은 0~1회.
 *   카드(isCard)는 <Today> <Practice> <Check>만 허용한다.
 */
export function checkLessonSections(
  body: string,
  layout: LessonLayout = "classic",
  opts: { isCard?: boolean } = {},
): string[] {
  if (layout === "classic") {
    const order = ["Concept", "Example", "Practice"];
    const found = sectionTags(body, order);
    const errors: string[] = [];
    if (found.join(",") !== order.join(",")) {
      errors.push(`본문 구획은 <Concept> → <Example> → <Practice> 순서로 한 번씩 있어야 해요 (현재: ${found.join(" → ") || "없음"})`);
    }
    return [...errors, ...checkClosingTags(body, order)];
  }

  const required = ["Today", "Practice", "Check"];
  const optional = ["More", "Stuck"];
  const found = sectionTags(body, [...required, ...optional]);
  const errors: string[] = [];
  const mainFlow = found.filter((t) => required.includes(t));
  if (mainFlow.join(",") !== required.join(",")) {
    errors.push(`본문 구획은 <Today> → <Practice> → <Check> 순서로 한 번씩 있어야 해요 (현재: ${mainFlow.join(" → ") || "없음"})`);
  }
  for (const tag of optional) {
    const n = found.filter((t) => t === tag).length;
    if (n > 1) errors.push(`<${tag}>는 한 번까지만 쓸 수 있어요 (현재 ${n}번)`);
  }
  if (opts.isCard) {
    const extra = [...new Set(found.filter((t) => !required.includes(t)))];
    if (extra.length > 0) errors.push(`카드는 <Today> <Practice> <Check>만 쓸 수 있어요 (현재 추가: ${extra.join(", ")})`);
  }
  return [...errors, ...checkClosingTags(body, [...new Set(found)])];
}

/** Figure/img에 alt가 있는지 검사. */
export function checkImageAlts(body: string): string[] {
  const errors: string[] = [];
  for (const m of body.matchAll(/<(Figure|img)\b([^>]*)>/g)) {
    if (!/\balt=/.test(m[2])) errors.push(`<${m[1]}>에 alt가 없어요`);
  }
  for (const m of body.matchAll(/!\[([^\]]*)\]\(/g)) {
    if (!m[1].trim()) errors.push("마크다운 이미지에 alt가 없어요");
  }
  return errors;
}

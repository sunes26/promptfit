import { z } from "zod";

/** 콘텐츠 규격 v1 — content/README.md와 함께 고친다. */

export const TOOLS = ["chatgpt", "claude", "gemini", "etc"] as const;
export const LEVELS = ["초급", "중급", "고급"] as const;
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

export const quizQuestionSchema = z
  .object({
    id: z.string().min(1),
    question: z.string().min(4),
    options: z
      .array(z.object({ id: z.string().min(1), text: z.string().min(1) }))
      .min(2)
      .max(5),
    answerId: z.string().min(1),
    explanation: z.string().min(5),
  })
  .refine((q) => q.options.some((o) => o.id === q.answerId), {
    message: "answerId가 보기 id 중에 없어요",
  })
  .refine((q) => new Set(q.options.map((o) => o.id)).size === q.options.length, {
    message: "보기 id가 겹쳐요",
  });

export const lessonSchema = baseSchema.extend({
  course: slug,
  order: z.number().int().min(1),
  minutes: z.number().int().min(1).max(60),
  outcomes: z.array(z.string().min(2)).min(1).max(5),
  videoId: z.string().optional(),
  quiz: z.array(quizQuestionSchema).min(2).max(3),
});

export const guideSchema = baseSchema.extend({
  category: z.string().min(2),
  audience: z.object({
    who: z.string().min(2),
    prepare: z.string().min(2),
    time: z.string().min(2),
  }),
});

const variableSchema = z.object({
  key: z.string().regex(/^[a-z][a-zA-Z0-9]*$/),
  label: z.string().min(1),
  placeholder: z.string().min(1),
  required: z.boolean().default(true),
});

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
});

export const courseSchema = z.object({
  id: slug,
  slug,
  level: z.enum(LEVELS),
  title: z.string().min(2),
  status: z.enum(["open", "coming-soon"]),
  summary: z.string().min(10),
  description: z.string().min(10),
  outcomes: z.array(z.object({ title: z.string(), detail: z.string() })).min(1),
  outline: z.array(outlineItemSchema).min(1),
  next: slug.nullable(),
});

export type Tool = (typeof TOOLS)[number];
export type Level = (typeof LEVELS)[number];
export type LessonMeta = z.infer<typeof lessonSchema>;
export type GuideMeta = z.infer<typeof guideSchema>;
export type PromptMeta = z.infer<typeof promptSchema>;
export type CourseMeta = z.infer<typeof courseSchema>;
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;

/** 강의 본문은 <Concept> → <Example> → <Practice> 순서로 정확히 한 번씩. */
export function checkLessonSections(body: string): string[] {
  const order = ["Concept", "Example", "Practice"];
  const found = [...body.matchAll(/<(Concept|Example|Practice)>/g)].map((m) => m[1]);
  const errors: string[] = [];
  if (found.join(",") !== order.join(",")) {
    errors.push(`본문 구획은 <Concept> → <Example> → <Practice> 순서로 한 번씩 있어야 해요 (현재: ${found.join(" → ") || "없음"})`);
  }
  for (const tag of order) {
    if (!body.includes(`</${tag}>`)) errors.push(`</${tag}> 닫는 태그가 없어요`);
  }
  return errors;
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

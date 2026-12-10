import { z } from "@/lib/zod";
import { isoDateString } from "./facts.schema";

/**
 * 용어 사전(content/glossary.json)의 형식. 규칙은 design §4-1, 구현 계획 §2-10.
 * 쉬운 말(plain)을 먼저, 전문 용어(term)를 뒤에 병기한다. 서버 모듈이 아니라 테스트·스크립트에서도 쓴다.
 */

export const GLOSSARY_REL = "glossary.json";

const TERM_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** 강의 id는 "<코스>-<이름>" 꼴이다(beginner-02, intermediate-04). 실제 강의가 있는지는 glossary.refs가 따로 본다. */
const LESSON_ID = /^[a-z0-9]+(?:-[a-z0-9]+)+$/;

export const glossaryTermSchema = z.object({
  /** 본문 `<Term id="token">`이 쓰는 id. 영문 소문자·숫자·하이픈 */
  id: z.string().regex(TERM_ID, "id는 영문 소문자·숫자·하이픈만 써요(예: context-window)"),
  /** 쉬운 말(먼저 보이는 이름). 예: "글자 조각" */
  plain: z.string().trim().min(2).max(40),
  /** 전문 용어(뒤에 병기). 예: "토큰" */
  term: z.string().trim().min(2).max(40),
  /** 처음 소개되는 강의 id. 용어 풀이 페이지가 "처음 나오는 곳" 링크로 쓴다 */
  firstLesson: z.string().regex(LESSON_ID, "firstLesson은 강의 id예요(예: beginner-02)"),
  /** 눌러서 보는 풀이. 쉬운 말로 2~3문장. 모델 이름·금액은 쓰지 않는다 */
  body: z.string().trim().min(20).max(400),
});

export const glossaryFileSchema = z
  .object({
    /** 풀이 전체를 마지막으로 점검한 날(사이트맵 lastModified) */
    lastVerified: isoDateString,
    terms: z.array(glossaryTermSchema).min(1),
  })
  .superRefine((file, ctx) => {
    const seen = {
      id: new Set<string>(),
      plain: new Set<string>(),
      term: new Set<string>(),
    };
    file.terms.forEach((t, i) => {
      for (const key of ["id", "plain", "term"] as const) {
        const value = t[key];
        if (seen[key].has(value)) {
          ctx.addIssue({ code: "custom", path: ["terms", i, key], message: `${key}가 겹쳐요: ${value}` });
        }
        seen[key].add(value);
      }
    });
  });

export type GlossaryTerm = z.infer<typeof glossaryTermSchema>;
export type GlossaryFile = z.infer<typeof glossaryFileSchema>;

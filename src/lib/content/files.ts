import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { z } from "zod";

/** 콘텐츠 루트. 테스트는 CONTENT_DIR로 픽스처 폴더를 가리킬 수 있다. */
// turbopackIgnore: 경로가 동적이라 Turbopack이 프로젝트 전체를 추적하지 않게 한다.
// 운영 서버 추적에는 next.config.ts의 outputFileTracingIncludes가 content/를 넣는다.
export const CONTENT_ROOT = path.resolve(
  /*turbopackIgnore: true*/ process.cwd(),
  process.env.CONTENT_DIR ?? "content",
);

export interface ContentFile<T> {
  meta: T;
  body: string;
  /** content 루트 기준 경로, 확장자 없음. 예: courses/beginner/03-be-specific */
  rel: string;
}

export function listMdx(dir: string): string[] {
  const abs = path.join(/*turbopackIgnore: true*/ CONTENT_ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  return fs
    .readdirSync(/*turbopackIgnore: true*/ abs, { withFileTypes: true })
    .flatMap((e) => {
      const child = path.posix.join(dir, e.name);
      if (e.isDirectory()) return listMdx(child);
      return e.name.endsWith(".mdx") && !e.name.startsWith("_") ? [child] : [];
    })
    .sort();
}

/** content/courses/<코스>/course.json 의 rel 경로 목록(정렬됨). course.json이 없는 폴더는 건너뛴다. */
export function listCourseFiles(): string[] {
  const abs = path.join(/*turbopackIgnore: true*/ CONTENT_ROOT, "courses");
  if (!fs.existsSync(abs)) return [];
  return fs
    .readdirSync(/*turbopackIgnore: true*/ abs, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => path.posix.join("courses", e.name, "course.json"))
    .filter((rel) => fs.existsSync(path.join(/*turbopackIgnore: true*/ CONTENT_ROOT, rel)))
    .sort();
}

export function readContent<S extends z.ZodType>(rel: string, schema: S): ContentFile<z.infer<S>> {
  const abs = path.join(/*turbopackIgnore: true*/ CONTENT_ROOT, rel);
  const raw = fs.readFileSync(abs, "utf8");
  const { data, content } = matter(raw);
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".") || "(전체)"}: ${i.message}`).join("\n");
    throw new Error(`콘텐츠 형식 오류: content/${rel}\n${issues}`);
  }
  return { meta: parsed.data, body: content, rel: rel.replace(/\.mdx$/, "") };
}

/** 운영 빌드에는 approved만, 개발 중에는 전부 보여 준다. */
export function isPublished(status: string): boolean {
  if (process.env.NODE_ENV !== "production" && process.env.CONTENT_SHOW_DRAFTS !== "0") return true;
  return status === "approved";
}

export function readJson<S extends z.ZodType>(rel: string, schema: S): z.infer<S> {
  const raw = fs.readFileSync(path.join(/*turbopackIgnore: true*/ CONTENT_ROOT, rel), "utf8");
  const parsed = schema.safeParse(JSON.parse(raw));
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`콘텐츠 형식 오류: content/${rel}\n${issues}`);
  }
  return parsed.data;
}

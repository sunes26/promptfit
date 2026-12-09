import { z } from "zod";
import { boardCategoryIdSchema } from "./schema";

export const WRITE_TITLE_MIN = 2;
export const WRITE_TITLE_MAX = 80;
export const WRITE_BODY_MIN = 10;
export const WRITE_BODY_MAX = 5000;

export type WriteField = "category" | "title" | "body";

/** 폼에 들어 있는 원본 값. 아직 고르지 않은 선택지는 빈 문자열이다. */
export interface WriteFormValues {
  readonly category: string;
  readonly title: string;
  readonly body: string;
}

export const EMPTY_WRITE_VALUES: WriteFormValues = { category: "", title: "", body: "" };

const categorySchema = boardCategoryIdSchema;
const titleSchema = z
  .string()
  .trim()
  .min(WRITE_TITLE_MIN, `제목은 ${WRITE_TITLE_MIN}자 이상 적어 주세요.`)
  .max(WRITE_TITLE_MAX, `제목은 ${WRITE_TITLE_MAX}자까지 적을 수 있어요.`);
const bodySchema = z
  .string()
  .trim()
  .min(WRITE_BODY_MIN, `내용은 ${WRITE_BODY_MIN}자 이상 적어 주세요.`)
  .max(WRITE_BODY_MAX, `내용은 ${WRITE_BODY_MAX.toLocaleString("ko-KR")}자까지 적을 수 있어요.`);

const validationSchema = z.object({
  category: categorySchema,
  title: titleSchema,
  body: bodySchema,
});

export type WriteFieldErrors = Partial<Record<WriteField, string>>;

export type WriteValidationResult =
  | { readonly ok: true; readonly data: z.infer<typeof validationSchema> }
  | { readonly ok: false; readonly errors: WriteFieldErrors };

const CATEGORY_ERROR = "분류를 선택해 주세요.";

/** 필드 표시 순서. 첫 에러 필드로 포커스를 옮길 때 쓴다. */
export const WRITE_FIELD_ORDER: readonly WriteField[] = ["category", "title", "body"];

export function validateWrite(values: WriteFormValues): WriteValidationResult {
  const parsed = validationSchema.safeParse(values);
  if (parsed.success) return { ok: true, data: parsed.data };

  const errors: WriteFieldErrors = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0] as WriteField | undefined;
    if (!field || errors[field]) continue;
    errors[field] = field === "category" ? CATEGORY_ERROR : issue.message;
  }
  return { ok: false, errors };
}

export function firstErrorField(errors: WriteFieldErrors): WriteField | undefined {
  return WRITE_FIELD_ORDER.find((field) => errors[field] !== undefined);
}

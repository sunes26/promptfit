import { z } from "@/lib/zod";
import { BOARD_IMAGE_MAX_PER_POST, BOARD_IMAGE_MESSAGES, countBodyImages } from "./image-format";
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
  .max(WRITE_BODY_MAX, `내용은 ${WRITE_BODY_MAX.toLocaleString("ko-KR")}자까지 적을 수 있어요.`)
  .refine((body) => countBodyImages(body) <= BOARD_IMAGE_MAX_PER_POST, BOARD_IMAGE_MESSAGES.tooMany);

const validationSchema = z.object({
  category: categorySchema,
  title: titleSchema,
  body: bodySchema,
});

const editSchema = validationSchema.pick({ title: true, body: true });

/** 글 수정 폼의 값. 분류는 바꿀 수 없어서 제목·내용만 있다. */
export interface EditFormValues {
  readonly title: string;
  readonly body: string;
}

export type WriteFieldErrors = Partial<Record<WriteField, string>>;

export type WriteValidationResult =
  | { readonly ok: true; readonly data: z.infer<typeof validationSchema> }
  | { readonly ok: false; readonly errors: WriteFieldErrors };

const CATEGORY_ERROR = "분류를 선택해 주세요.";

/** 필드 표시 순서. 첫 에러 필드로 포커스를 옮길 때 쓴다. */
export const WRITE_FIELD_ORDER: readonly WriteField[] = ["category", "title", "body"];

function collectErrors(issues: readonly { path: readonly PropertyKey[]; message: string }[]): WriteFieldErrors {
  const errors: WriteFieldErrors = {};
  for (const issue of issues) {
    const field = issue.path[0] as WriteField | undefined;
    if (!field || errors[field]) continue;
    errors[field] = field === "category" ? CATEGORY_ERROR : issue.message;
  }
  return errors;
}

export function validateWrite(values: WriteFormValues): WriteValidationResult {
  const parsed = validationSchema.safeParse(values);
  if (parsed.success) return { ok: true, data: parsed.data };
  return { ok: false, errors: collectErrors(parsed.error.issues) };
}

export type EditValidationResult =
  | { readonly ok: true; readonly data: EditFormValues }
  | { readonly ok: false; readonly errors: WriteFieldErrors };

/** 수정 입력 검사. 글쓰기와 같은 제목·내용 규칙을 쓴다(분류는 검사하지 않는다). */
export function validateEdit(values: EditFormValues): EditValidationResult {
  const parsed = editSchema.safeParse(values);
  if (parsed.success) return { ok: true, data: parsed.data };
  return { ok: false, errors: collectErrors(parsed.error.issues) };
}

export function firstErrorField(errors: WriteFieldErrors): WriteField | undefined {
  return WRITE_FIELD_ORDER.find((field) => errors[field] !== undefined);
}

import { z } from "@/lib/zod";
import { isSitePath } from "./site-path";
import { SOURCE_TYPES, VAULT_LIMITS } from "./types";

/*
 * 서버 액션 입력 검사(zod). DB 제약(0037)과 같은 한도를 먼저 확인한다.
 * 클라이언트 번들에 넣지 않는다(비회원 브라우저 저장소는 local-store.ts의 손글씨 검사기를 쓴다).
 */

export const idSchema = z.uuid();

const title = z.string().trim().min(1).max(VAULT_LIMITS.title);
const body = z.string().min(1).max(VAULT_LIMITS.body).refine((v) => v.trim() !== "", "본문을 입력해 주세요.");
const memo = z.string().max(VAULT_LIMITS.memo);

/** 사이트 안 경로만('/'로 시작하고 '//'·'/\'가 아님). 화면에서 링크로 쓰므로 바깥 주소·스크립트 주소를 막는다. */
const sitePath = z
  .string()
  .max(VAULT_LIMITS.sourceHref)
  .refine(isSitePath, "사이트 안 경로만 쓸 수 있어요.");

export const blankValuesSchema = z
  .record(z.string().max(VAULT_LIMITS.title), z.string().max(VAULT_LIMITS.body))
  .refine((v) => new TextEncoder().encode(JSON.stringify(v)).length <= VAULT_LIMITS.blankValuesBytes, "빈칸 값이 너무 커요.");

export const createInputSchema = z
  .object({
    title,
    body,
    originalBody: body.nullable(),
    sourceType: z.enum(SOURCE_TYPES),
    sourceRef: z.string().min(1).max(VAULT_LIMITS.sourceRef).nullable(),
    sourceHref: sitePath.nullable(),
    blankValues: blankValuesSchema.default({}),
    memo: memo.default(""),
  })
  .refine((v) => (v.sourceType === "custom") === (v.sourceRef === null), {
    message: "출처 정보가 맞지 않아요.",
    path: ["sourceRef"],
  });

export type CreateInput = z.infer<typeof createInputSchema>;

export const updateInputSchema = z
  .object({
    id: idSchema,
    title: title.optional(),
    body: body.optional(),
    blankValues: blankValuesSchema.optional(),
    memo: memo.optional(),
  })
  .refine((v) => v.title !== undefined || v.body !== undefined || v.blankValues !== undefined || v.memo !== undefined, {
    message: "고칠 값이 없어요.",
  });

export type UpdateInput = z.infer<typeof updateInputSchema>;

/** 비회원 항목 합치기·북마크 이전 한 번에 받는 최대 개수 */
export const importInputSchema = z.array(createInputSchema).max(VAULT_LIMITS.maxGuestItems);

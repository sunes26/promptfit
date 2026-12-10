import { z } from "@/lib/zod";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { allowMemoryInbox } from "@/lib/inbox-storage-mode";
import {
  CONTACT_BODY_MAX,
  CONTACT_BODY_MIN,
  CONTACT_CATEGORY_VALUES,
  CONTACT_EMAIL_MAX,
  CONTACT_MESSAGES as MSG,
  type ContactCategory,
} from "./contact-shared";

export { CONTACT_MESSAGES } from "./contact-shared";

// 줄바꿈·탭을 뺀 제어 문자
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const contactSchema = z.object({
  category: z.enum(CONTACT_CATEGORY_VALUES, { error: MSG.category }),
  /** 답장 받을 주소. 비워도 된다(비우면 답장 없이 읽기만 한다). */
  replyEmail: z
    .string({ error: MSG.email })
    .trim()
    .max(CONTACT_EMAIL_MAX, MSG.email)
    .refine((v) => v === "" || EMAIL_PATTERN.test(v), MSG.email)
    .optional(),
  body: z
    .string({ error: MSG.invalid })
    .transform((v) => v.replace(CONTROL_CHARS, "").trim())
    .pipe(z.string().min(CONTACT_BODY_MIN, MSG.tooShort).max(CONTACT_BODY_MAX, MSG.tooLong)),
  /** 사람 눈에 안 보이는 칸. 채워져 있으면 봇이다. */
  website: z.string().max(500).optional(),
});

export type ContactInput = z.infer<typeof contactSchema>;

export interface StoredContactMessage {
  readonly category: ContactCategory;
  readonly replyEmail: string | null;
  readonly body: string;
  readonly createdAt: string;
}

/*
 * 저장: Supabase `contact_messages` 테이블(service_role로 insert, 0013_inboxes.sql).
 * 서비스 키가 없는 개발·테스트 환경에서만 서버 메모리에 임시로 쌓는다. 운영에서 키가 없으면 실패로 돌린다.
 * 답장 이메일은 개인정보라 로그·오류 메시지에 싣지 않는다.
 */
let store: readonly StoredContactMessage[] = [];

export async function saveContactMessage(
  message: Pick<ContactInput, "category" | "replyEmail" | "body">,
): Promise<void> {
  const replyEmail = message.replyEmail ? message.replyEmail : null;
  const client = createSupabaseAdminClient();
  if (client) {
    const { error } = await client.from("contact_messages").insert({
      category: message.category,
      reply_email: replyEmail,
      body: message.body,
    });
    if (error) throw error;
    return;
  }
  if (!allowMemoryInbox()) {
    throw new Error("contact_messages: service client unavailable");
  }
  store = [
    ...store,
    { category: message.category, replyEmail, body: message.body, createdAt: new Date().toISOString() },
  ];
}

/** 테스트용 조회 */
export function getSavedContactMessages(): readonly StoredContactMessage[] {
  return store;
}

/** 테스트용 초기화 */
export function clearSavedContactMessages(): void {
  store = [];
}

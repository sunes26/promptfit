import { z } from "@/lib/zod";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { allowMemoryInbox } from "@/lib/inbox-storage-mode";
import {
  COURSE_REQUEST_MAX,
  COURSE_REQUEST_MESSAGES,
  COURSE_REQUEST_MIN,
  COURSE_REQUEST_SOURCES,
  COURSE_REQUEST_TOOLS,
  containsLink,
  type CourseRequestSource,
} from "./course-request-shared";

export {
  COURSE_REQUEST_MAX,
  COURSE_REQUEST_MESSAGES,
  COURSE_REQUEST_MIN,
  COURSE_REQUEST_SOURCES,
  COURSE_REQUEST_TOOLS,
  containsLink,
  type CourseRequestSource,
};

export const courseRequestSchema = z.object({
  text: z
    .string({ error: COURSE_REQUEST_MESSAGES.invalid })
    .trim()
    .min(COURSE_REQUEST_MIN, COURSE_REQUEST_MESSAGES.tooShort)
    .max(COURSE_REQUEST_MAX, COURSE_REQUEST_MESSAGES.tooLong)
    .refine((v) => !containsLink(v), COURSE_REQUEST_MESSAGES.hasLink),
  tools: z.array(z.enum(COURSE_REQUEST_TOOLS)).max(6, COURSE_REQUEST_MESSAGES.invalid),
  source: z.enum(COURSE_REQUEST_SOURCES),
  /** 사람 눈에 안 보이는 칸. 채워져 있으면 봇이다. */
  website: z.string().max(500).optional(),
});

export type CourseRequestInput = z.infer<typeof courseRequestSchema>;

export interface StoredCourseRequest {
  readonly text: string;
  readonly tools: readonly string[];
  readonly source: CourseRequestSource;
  readonly createdAt: string;
}

/*
 * 저장: Supabase `course_requests` 테이블(service_role로 insert, 0013_inboxes.sql).
 * 서비스 키가 없는 개발·테스트 환경에서만 서버 메모리에 임시로 쌓는다. 운영에서 키가 없으면 실패로 돌린다.
 */
let store: readonly StoredCourseRequest[] = [];

export async function saveCourseRequest(
  req: Pick<CourseRequestInput, "text" | "tools" | "source">,
): Promise<void> {
  const client = createSupabaseAdminClient();
  if (client) {
    const { error } = await client.from("course_requests").insert({
      text: req.text,
      tools: [...req.tools],
      source: req.source,
    });
    if (error) throw error;
    return;
  }
  if (!allowMemoryInbox()) {
    throw new Error("course_requests: service client unavailable");
  }
  const entry: StoredCourseRequest = {
    text: req.text,
    tools: [...req.tools],
    source: req.source,
    createdAt: new Date().toISOString(),
  };
  store = [...store, entry];
}

/** 테스트용 조회 */
export function getSavedCourseRequests(): readonly StoredCourseRequest[] {
  return store;
}

/** 테스트용 초기화 */
export function clearSavedCourseRequests(): void {
  store = [];
}

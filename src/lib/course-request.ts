import { z } from "zod";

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
 * 임시 저장소: 서버 메모리. 인스턴스가 바뀌면 사라진다.
 * TODO(P3): Supabase `course_requests` 테이블 insert로 교체한다. 호출부는 그대로 둔다.
 */
let store: readonly StoredCourseRequest[] = [];

export async function saveCourseRequest(
  req: Pick<CourseRequestInput, "text" | "tools" | "source">,
): Promise<void> {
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

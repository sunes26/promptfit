"use client";

import { useCallback } from "react";
import type { CourseRequestValue } from "./useCourseRequestForm";
import {
  COURSE_REQUEST_MESSAGES,
  type CourseRequestSource,
} from "@/lib/course-request-shared";

interface ErrorBody {
  error?: { message?: unknown };
}

/** 요청 폼의 onSubmit에 꽂는 전송 함수. 실패하면 사용자용 문장을 담은 Error를 던진다. */
export function useCourseRequestSubmit(
  source: CourseRequestSource,
): (value: CourseRequestValue) => Promise<void> {
  return useCallback(
    async (value) => {
      let response: Response;
      try {
        response = await fetch("/api/course-requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: value.text, tools: value.tools, source }),
        });
      } catch {
        throw new Error(COURSE_REQUEST_MESSAGES.server);
      }
      if (response.ok) return;
      const data = (await response.json().catch(() => ({}))) as ErrorBody;
      const message = data.error?.message;
      throw new Error(typeof message === "string" && message ? message : COURSE_REQUEST_MESSAGES.server);
    },
    [source],
  );
}

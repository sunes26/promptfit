"use client";

import type { CourseRequestSource } from "@/lib/course-request-shared";
import { CourseRequestForm } from "./CourseRequestForm";
import { useCourseRequestSubmit } from "./useCourseRequestSubmit";

export interface CourseRequestSectionProps {
  source?: CourseRequestSource;
}

/** 코스 요청 폼 영역. /api/course-requests 로 보낸다. */
export function CourseRequestSection({ source = "courses" }: CourseRequestSectionProps) {
  const submit = useCourseRequestSubmit(source);
  return (
    <div id="course-request" className="scroll-mt-20">
      <CourseRequestForm onSubmit={submit} />
    </div>
  );
}

"use client";

import type { CourseRequestSource } from "@/lib/course-request-shared";
import { CourseRequestBand } from "./CourseRequestBand";
import { useCourseRequestSubmit } from "./useCourseRequestSubmit";

export interface CourseRequestSectionProps {
  source?: CourseRequestSource;
  className?: string;
}

/** 코스 요청 띠. /api/course-requests 로 보낸다. */
export function CourseRequestSection({ source = "courses", className }: CourseRequestSectionProps) {
  const submit = useCourseRequestSubmit(source);
  return (
    <div id="course-request" className={className ? `scroll-mt-24 ${className}` : "scroll-mt-24"}>
      <CourseRequestBand onSubmit={submit} />
    </div>
  );
}

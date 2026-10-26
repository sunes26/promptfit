"use client";

import { CourseRequestForm } from "@/components/learn/CourseRequestForm";
import { useCourseRequestSubmit } from "@/components/learn/useCourseRequestSubmit";

/** 홈 하단 "이런 강의가 있으면 좋겠어요". /api/course-requests 로 보낸다. */
export function CourseRequestBlock() {
  const submit = useCourseRequestSubmit("home");
  return <CourseRequestForm onSubmit={submit} />;
}

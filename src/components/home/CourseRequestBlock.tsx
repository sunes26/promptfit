"use client";

import { CourseRequestForm } from "@/components/learn/CourseRequestForm";

/**
 * 홈 하단 "이런 강의가 있으면 좋겠어요".
 * 요청을 받을 저장소(P3)가 정해지기 전까지는 전송을 성공으로만 처리한다.
 */
export function CourseRequestBlock() {
  return <CourseRequestForm onSubmit={async () => undefined} />;
}

"use client";

import { CourseRequestForm } from "./CourseRequestForm";

/**
 * 코스 요청 폼 영역. 서버 컴포넌트에서 함수를 넘길 수 없어 클라이언트로 감쌌다.
 * 실제 전송은 P4에서 연결한다. 지금은 성공 화면까지만 보여 준다.
 */
export function CourseRequestSection() {
  return (
    <div id="course-request" className="scroll-mt-20">
      <CourseRequestForm onSubmit={async () => undefined} />
    </div>
  );
}

import type { Metadata } from "next";
import { LearningRecord } from "@/components/me/LearningRecord";
import { toLessonRef } from "@/components/learn/course-input";
import { DiagnosticEntry } from "@/components/learn/DiagnosticEntry";
import { lessonCount } from "@/components/learn/course-stats";
import type { MeCourse } from "@/components/me/types";
import { getLessons, getVisibleCourses } from "@/lib/content";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const TITLE = "내 학습";
const DESCRIPTION = "진도, 배지, 북마크를 모아 봐요. 로그인하면 계정에 저장돼 다른 기기에서도 이어져요.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  robots: { index: false, follow: false },
  ...pageOpenGraph({ path: "/me", title: TITLE, description: DESCRIPTION }),
};

/** 요청 정보를 읽지 않는 정적 껍데기. 기록은 브라우저에서만 채운다. */
function buildCourses(): MeCourse[] {
  return getVisibleCourses().map((course) => ({
    id: course.slug,
    slug: course.slug,
    title: course.title,
    open: course.status === "open",
    total: lessonCount(course),
    lessons: getLessons(course.slug).map(toLessonRef),
  }));
}

export default function MePage() {
  return (
    <>
      <DiagnosticEntry
        lessons={getLessons("beginner").map(toLessonRef)}
        className="pb-4 text-body-sm text-text-secondary"
      />
      <LearningRecord courses={buildCourses()} />
    </>
  );
}

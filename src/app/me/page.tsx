import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { LearningRecord } from "@/components/me/LearningRecord";
import { MeStats } from "@/components/me/MeStats";
import { toLessonRef } from "@/components/learn/course-input";
import { DiagnosticEntry } from "@/components/learn/DiagnosticEntry";
import { lessonCount } from "@/components/learn/course-stats";
import type { MeCourse } from "@/components/me/types";
import { getLessons, getVisibleCourses } from "@/lib/content";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const TITLE = "내 학습";
const DESCRIPTION = "이 브라우저에 저장된 진도, 배지, 북마크를 모아 봐요.";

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
    <Container className="pb-16 pt-3 md:pb-[72px] md:pt-7">
      <header className="flex flex-col gap-3 pb-4 md:flex-row md:items-center md:gap-10 md:pb-8">
        <div className="min-w-0 flex-1">
          <h1 className="text-h2 font-bold text-text-primary md:text-h1">내 학습</h1>
          <p className="mt-1 text-body-sm text-text-secondary md:mt-2.5 md:text-body">
            이어서 배울 강의와 저장한 북마크를 모아 봤어요. 기록은 이 브라우저에만 저장돼요.
          </p>
        </div>
        <MeStats />
      </header>
      <DiagnosticEntry lessons={getLessons("beginner").map(toLessonRef)} className="pb-4 text-body-sm text-text-secondary" />
      <LearningRecord courses={buildCourses()} />
    </Container>
  );
}

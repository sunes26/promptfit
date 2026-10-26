import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { LearningRecord } from "@/components/me/LearningRecord";
import type { MeCourse } from "@/components/me/types";
import { getCourses, getLessons } from "@/lib/content";

export const metadata: Metadata = {
  title: "내 학습 기록",
  description: "이 브라우저에 저장된 진도, 배지, 북마크를 모아 봐요.",
  alternates: { canonical: "/me" },
  robots: { index: false, follow: false },
};

/** 요청 정보를 읽지 않는 정적 껍데기. 기록은 브라우저에서만 채운다. */
function buildCourses(): MeCourse[] {
  return getCourses().map((course) => ({
    id: course.slug,
    slug: course.slug,
    title: course.title,
    open: course.status === "open",
    total: course.outline.length,
    lessons: getLessons(course.slug).map((l) => ({
      id: l.id,
      slug: l.slug,
      title: l.title,
      order: l.order,
    })),
  }));
}

export default function MePage() {
  return (
    <Container className="pb-16 pt-10 md:pt-14">
      <h1 className="text-h2 font-bold text-text-primary md:text-h1">내 학습 기록</h1>
      <p className="mt-3 max-w-prose text-body text-text-secondary">
        지금은 이 브라우저에 저장된 기록이에요. 로그인 기능이 열리면 계정에 옮겨 드려요.
      </p>
      <LearningRecord courses={buildCourses()} />
    </Container>
  );
}

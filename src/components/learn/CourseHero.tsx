import { Container } from "@/components/layout/Container";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { LevelTag } from "@/components/ui/Tag";
import type { CourseMeta } from "@/lib/content/schema";
import { SITE } from "@/lib/site";
import { CourseProgressBox } from "./CourseProgressBox";
import type { LessonRef } from "./course-progress";
import { courseMetaText, toTagLevel } from "./course-stats";
import { WaitlistButton } from "./WaitlistButton";

export interface CourseHeroProps {
  course: CourseMeta;
  /** 공개된 강의, 순서대로. 비어 있거나 준비 중 코스면 알림 신청 버튼을 보여 준다. */
  lessons: readonly LessonRef[];
}

export function CourseHero({ course, lessons }: CourseHeroProps) {
  const showProgress = course.status === "open" && lessons.length > 0;
  return (
    <section className="bg-bg-surface py-8 md:py-10">
      <Container className="grid gap-8 md:grid-cols-[1fr_360px] md:items-start">
        <div>
          <Breadcrumb
            baseUrl={SITE.url}
            items={[{ label: "학습 코스", href: "/courses" }, { label: course.title }]}
          />
          <div className="mt-3">
            <LevelTag level={toTagLevel(course.level)} />
          </div>
          <h1 className="mt-3 text-h2 font-bold text-text-primary md:text-h1">{course.title}</h1>
          <p className="mt-4 max-w-prose text-body text-text-secondary">{course.description}</p>
          <p className="mt-4 text-caption text-text-secondary">
            {courseMetaText(course)}
            {course.status === "open" ? " · 무료" : ""}
          </p>
        </div>

        {showProgress ? (
          <CourseProgressBox
            input={{
              courseId: course.slug,
              courseSlug: course.slug,
              courseTitle: course.title,
              total: course.outline.length,
              orders: course.outline.map((o) => o.order),
              lessons,
            }}
          />
        ) : (
          <aside aria-label="알림 신청" className="rounded-card border border-border-default bg-bg-card p-6">
            <h2 className="text-body-sm font-semibold text-text-primary">준비 중인 코스예요</h2>
            <p className="mt-2 text-caption text-text-secondary">공개되면 알려 드릴게요</p>
            <WaitlistButton courseId={course.slug} size="lg" className="mt-4" />
          </aside>
        )}
      </Container>
    </section>
  );
}

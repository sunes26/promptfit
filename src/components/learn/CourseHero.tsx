import { Container } from "@/components/layout/Container";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Button } from "@/components/ui/Button";
import { LevelTag } from "@/components/ui/Tag";
import type { CourseMeta } from "@/lib/content/schema";
import { SITE } from "@/lib/site";
import { courseMetaText, toTagLevel } from "./course-stats";

export interface CourseHeroProps {
  course: CourseMeta;
  /** 시작할 첫 강의 주소. 없으면 알림 신청 버튼을 보여 준다. */
  firstLessonHref?: string;
}

export function CourseHero({ course, firstLessonHref }: CourseHeroProps) {
  const startHref = course.status === "open" ? firstLessonHref : undefined;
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

        <aside aria-label="내 진행 상황" className="rounded-card border border-border-default bg-bg-card p-6">
          {startHref ? (
            <>
              <h2 className="text-body-sm font-semibold text-text-primary">내 진행 상황</h2>
              <p className="mt-2 text-caption text-text-secondary">로그인하면 진도가 저장돼요</p>
              <Button href={startHref} size="lg" className="mt-4 w-full">
                1강 시작하기
              </Button>
            </>
          ) : (
            <>
              <h2 className="text-body-sm font-semibold text-text-primary">준비 중인 코스예요</h2>
              <p className="mt-2 text-caption text-text-secondary">공개되면 알려 드릴게요</p>
              <Button href="/courses#course-request" variant="secondary" size="lg" className="mt-4 w-full">
                공개되면 알림 받기
              </Button>
            </>
          )}
        </aside>
      </Container>
    </section>
  );
}

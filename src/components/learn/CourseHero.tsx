import Image from "next/image";
import { Container } from "@/components/layout/Container";
import { Badge } from "@/components/ui/Badge";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import type { CourseMeta } from "@/lib/content/schema";
import Link from "next/link";
import { CourseProgressBox } from "./CourseProgressBox";
import { buildCourseProgressInput } from "./course-input";
import type { LessonRef } from "./course-progress";
import { courseMetaParts } from "./course-stats";
import { courseImage } from "./course-visual";
import { WaitlistButton } from "./WaitlistButton";
import { EXPERIENCED_COURSE } from "./safety-gate";

export interface CourseHeroProps {
  course: CourseMeta;
  /** 공개된 강의, 순서대로. 비어 있거나 준비 중 코스면 알림 신청 버튼을 보여 준다. */
  lessons: readonly LessonRef[];
}

/**
 * 코스 상세 위쪽(시안 31:149·31:153). PC는 글 왼쪽·그림 오른쪽, 모바일은 글 → 그림 → 진행 순서.
 */
export function CourseHero({ course, lessons }: CourseHeroProps) {
  const open = course.status === "open";
  const showProgress = open && lessons.length > 0;
  const image = courseImage(course.level);

  return (
    <Container className="pt-2">
      <Breadcrumb items={[{ label: "학습 코스", href: "/courses" }, { label: course.title }]} />
      <div className="grid gap-5 pb-10 pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:gap-x-12 lg:gap-y-5 lg:pb-11 lg:pt-5">
        <div className="flex flex-col items-start gap-4 lg:self-end">
          <Badge variant="new">{course.level}</Badge>
          <h1 className="text-h2 font-bold text-text-primary md:text-h1">{course.title}</h1>
          <p className="max-w-[560px] text-body-lg text-text-secondary">{course.description}</p>
          <p className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-body-sm font-bold text-teal-strong">
            {courseMetaParts(course).map((part) => (
              <span key={part}>{part}</span>
            ))}
            <span>{open ? "무료" : "준비 중"}</span>
          </p>
        </div>

        <div className="relative aspect-[520/340] w-full overflow-hidden rounded-image bg-bg-surface lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <Image
            src={image.src}
            alt=""
            fill
            loading="eager"
            sizes="(min-width: 1024px) 520px, 100vw"
            className="object-cover object-right-bottom"
          />
        </div>

        <div className="lg:col-start-1 lg:row-start-2 lg:self-start">
          {showProgress ? (
            <CourseProgressBox input={buildCourseProgressInput(course, lessons)} />
          ) : (
            <div className="max-w-sm">
              <p className="mb-3 text-body-sm text-text-secondary">
                준비 중인 코스예요. 공개되면 알려 드릴게요.
              </p>
              <WaitlistButton courseId={course.slug} variant="primary" size="lg" />
            </div>
          )}
          {showProgress && course.slug === EXPERIENCED_COURSE ? (
            <p className="mt-4 text-body-sm text-text-secondary">
              AI를 이미 써 보셨나요?{" "}
              <Link
                href={`/courses/${course.slug}/experienced`}
                className="link inline-flex min-h-11 items-center font-bold"
              >
                이미 써 봤어요
              </Link>
            </p>
          ) : null}
        </div>
      </div>
    </Container>
  );
}

import type { CourseMeta } from "@/lib/content/schema";
import { WaitlistButton } from "./WaitlistButton";

export interface NextCourseWaitlistProps {
  next: Pick<CourseMeta, "slug" | "title" | "summary">;
}

/** 다음 코스가 아직 준비 중일 때 코스 상세 옆에 두는 "공개되면 알림 받기" 상자. */
export function NextCourseWaitlist({ next }: NextCourseWaitlistProps) {
  return (
    <section aria-labelledby="next-course-title" className="rounded-panel border border-border-default p-6 md:p-[26px]">
      <p className="text-caption font-bold text-teal-strong">다음 코스 · 준비 중</p>
      <h2 id="next-course-title" className="mt-1.5 text-body-lg font-bold leading-snug text-text-primary">
        {next.title}
      </h2>
      <p className="mt-2 text-body-sm text-text-secondary">{next.summary}</p>
      <WaitlistButton courseId={next.slug} className="mt-4" />
    </section>
  );
}

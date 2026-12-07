"use client";

import type { ReactNode } from "react";
import { CourseRevisionNotice } from "@/components/learn/CourseRevisionNotice";
import { useHydrated, useProgress } from "@/lib/progress";
import { BookmarkList } from "./BookmarkList";
import { CourseProgressList } from "./CourseProgressList";
import { meCourseInput } from "./stats";
import { BadgeList, CompletedList } from "./RecordLists";
import { ResetProgress } from "./ResetProgress";
import { BANNER_MIN_H, ResumeBanner } from "./ResumeBanner";
import type { MeCourse } from "./types";

interface SectionProps {
  id: string;
  title: string;
  count?: number;
  srOnlyTitle?: boolean;
  className?: string;
  children: ReactNode;
}

function Section({ id, title, count, srOnlyTitle = false, className = "", children }: SectionProps) {
  const headingId = `me-${id}`;
  return (
    <section aria-labelledby={headingId} className={className}>
      <h2
        id={headingId}
        className={srOnlyTitle ? "sr-only" : "mb-2.5 text-h3 font-bold text-text-primary md:mb-4 md:text-h2"}
      >
        {title}
        {count !== undefined ? <span className="ml-2 text-accent">{count}</span> : null}
      </h2>
      {children}
    </section>
  );
}

/** 하이드레이션 전 자리 표시. 실제 내용과 같은 최소 높이를 잡고 움직이지 않는다. */
function Placeholder({ label, minH = "min-h-36" }: { label: string; minH?: string }) {
  return <div role="status" aria-label={`${label} 불러오는 중`} className={`${minH} rounded-card bg-bg-surface`} />;
}

export interface LearningRecordProps {
  courses: readonly MeCourse[];
}

export function LearningRecord({ courses }: LearningRecordProps) {
  const state = useProgress();
  const hydrated = useHydrated();
  const bookmarks = [...state.bookmarks].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div className="flex flex-col gap-8 md:gap-12">
      <Section id="resume" title="이어서 듣기" srOnlyTitle>
        {hydrated ? (
          <ResumeBanner courses={courses} state={state} />
        ) : (
          <Placeholder label="이어서 듣기" minH={BANNER_MIN_H} />
        )}
      </Section>
      <Section id="courses" title="코스 진행">
        {courses.map((course) => (
          <CourseRevisionNotice key={course.id} input={meCourseInput(course)} className="mb-4" />
        ))}
        <CourseProgressList courses={courses} state={state} />
      </Section>
      <Section id="bookmarks" title="북마크" count={hydrated ? bookmarks.length : undefined}>
        {hydrated ? <BookmarkList items={bookmarks} /> : <Placeholder label="북마크" />}
      </Section>
      <div className="grid gap-8 md:gap-12 lg:grid-cols-2 lg:gap-5">
        <Section id="completed" title="완료한 강의">
          {hydrated ? <CompletedList courses={courses} state={state} /> : <Placeholder label="완료한 강의" />}
        </Section>
        <Section id="badges" title="받은 배지">
          {hydrated ? <BadgeList courses={courses} state={state} /> : <Placeholder label="받은 배지" />}
        </Section>
      </div>
      <section aria-label="기록 지우기" className="border-t border-border-default pt-6">
        <ResetProgress />
      </section>
    </div>
  );
}

"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { CourseRevisionNotice } from "@/components/learn/CourseRevisionNotice";
import { useHydrated, useProgress } from "@/lib/progress";
import { collectActiveDays, kstDay } from "@/lib/progress/activity";
import { deriveAchievements } from "./achievements";
import { BookmarkList } from "./BookmarkList";
import { CourseProgressList } from "./CourseProgressList";
import { meCourseInput } from "./stats";
import { AchievementList, CompletedList } from "./RecordLists";
import { ResetProgress } from "./ResetProgress";
import { BANNER_MIN_H, ResumeBanner } from "./ResumeBanner";
import { StreakCard } from "./StreakCard";
import { SyncStatusLine } from "./SyncStatusLine";
import type { MeCourse } from "./types";

interface SectionProps {
  id: string;
  title: string;
  count?: number;
  /** count 옆에 "/ total"로 붙는 전체 수 */
  total?: number;
  srOnlyTitle?: boolean;
  className?: string;
  children: ReactNode;
}

function Section({ id, title, count, total, srOnlyTitle = false, className = "", children }: SectionProps) {
  const headingId = `me-${id}`;
  return (
    <section aria-labelledby={headingId} className={className}>
      <h2
        id={headingId}
        className={srOnlyTitle ? "sr-only" : "mb-2.5 text-h3 font-bold text-text-primary md:mb-4 md:text-h2"}
      >
        {title}
        {count !== undefined ? <span className="ml-2 text-accent"> {count}</span> : null}
        {count !== undefined && total !== undefined ? (
          <span className="ml-1.5 text-body font-medium text-text-tertiary"> / {total}</span>
        ) : null}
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
  /** 오늘(한국 날짜 "YYYY-MM-DD"). 테스트용. 없으면 브라우저 시계로 정한다. */
  today?: string;
}

const currentDay = (): string => kstDay(new Date()) ?? "";
const serverDay = (): string => "";

function subscribeDay(onChange: () => void): () => void {
  window.addEventListener("focus", onChange);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.removeEventListener("focus", onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/**
 * 오늘의 한국 날짜. 브라우저에서만 읽고(정적 껍데기 프리렌더에는 시계를 쓰지 않는다),
 * 화면을 켜 둔 채 자정을 넘겨도 돌아오면(포커스·탭 전환) 다시 읽는다.
 */
function useToday(fixed?: string): string {
  const live = useSyncExternalStore(subscribeDay, currentDay, serverDay);
  return fixed ?? live;
}

export function LearningRecord({ courses, today: fixedToday }: LearningRecordProps) {
  const state = useProgress();
  const hydrated = useHydrated();
  const today = useToday(fixedToday);
  const activeDays = collectActiveDays(state);
  const achievements = deriveAchievements(state, courses, today);
  const earnedCount = achievements.filter((a) => a.earned).length;
  const bookmarks = [...state.bookmarks].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div className="flex flex-col gap-8 md:gap-12">
      <SyncStatusLine />
      <Section id="resume" title="이어서 듣기" srOnlyTitle>
        {hydrated ? (
          <ResumeBanner courses={courses} state={state} />
        ) : (
          <Placeholder label="이어서 듣기" minH={BANNER_MIN_H} />
        )}
      </Section>
      <Section id="streak" title="연속 학습" srOnlyTitle>
        {hydrated ? <StreakCard days={activeDays} today={today} /> : <Placeholder label="연속 학습" minH="min-h-40" />}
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
        <Section
          id="badges"
          title="받은 배지"
          count={hydrated ? earnedCount : undefined}
          total={hydrated ? achievements.length : undefined}
        >
          {hydrated ? <AchievementList items={achievements} /> : <Placeholder label="받은 배지" />}
        </Section>
      </div>
      <section aria-label="기록 지우기" className="border-t border-border-default pt-6">
        <ResetProgress />
      </section>
    </div>
  );
}

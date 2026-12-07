import Link from "next/link";
import { effectiveRecord } from "@/lib/progress/selectors";
import type { ProgressState } from "@/lib/progress/types";
import { formatShortDate, lessonHref, type CourseProgressInput } from "./course-progress";

export interface CompleteOutlineItem {
  order: number;
  /** 표시 번호("0"). 없으면 order */
  code?: string;
  title: string;
  quizCount: number;
}

export interface CompleteLessonTableProps {
  input: CourseProgressInput;
  outline: readonly CompleteOutlineItem[];
  state: ProgressState;
}

const HEAD = "px-3 py-3 text-left text-caption font-bold text-text-secondary md:px-5";
const CELL = "px-3 py-2 text-caption tabular-nums text-text-secondary md:px-5 md:text-body-sm";

/** 수료 화면 "강의별 기록": 강의마다 퀴즈 점수·완료일, 강의로 돌아가는 링크(4안 카드 표). */
export function CompleteLessonTable({ input, outline, state }: CompleteLessonTableProps) {
  return (
    <section aria-labelledby="lesson-record-title" className="mx-auto mt-14 w-full max-w-[720px] md:mt-16">
      <h2 id="lesson-record-title" className="text-h3 font-bold text-text-primary md:text-h2">
        강의별 기록
      </h2>
      <div className="mt-5 overflow-hidden rounded-panel border border-border-default bg-bg-card shadow-card">
        <table className="w-full border-collapse">
          <caption className="sr-only">강의별 퀴즈 점수와 완료일</caption>
          <thead className="bg-bg-surface">
            <tr>
              <th scope="col" className={`${HEAD} w-12 md:w-16`}>
                강
              </th>
              <th scope="col" className={HEAD}>
                제목
              </th>
              <th scope="col" className={`${HEAD} w-16 md:w-20`}>
                퀴즈
              </th>
              <th scope="col" className={`${HEAD} w-20 md:w-24`}>
                완료일
              </th>
            </tr>
          </thead>
          <tbody>
            {outline.map((o) => {
              const lesson = input.lessons.find((l) => l.order === o.order);
              const rec = lesson ? effectiveRecord(state, lesson) : undefined;
              const right = Math.min(rec?.lastQuiz?.correctIds.length ?? 0, o.quizCount);
              return (
                <tr key={o.order} className="border-t border-border-default">
                  <th scope="row" className={`${CELL} font-bold text-text-primary`}>
                    {o.code ?? o.order}
                  </th>
                  <td className="px-3 py-1 text-body-sm text-text-primary md:px-5">
                    {lesson ? (
                      <Link
                        href={lessonHref(input.courseSlug, lesson)}
                        className="inline-flex min-h-11 items-center font-medium hover:text-accent-strong hover:underline"
                      >
                        {o.title}
                      </Link>
                    ) : (
                      o.title
                    )}
                  </td>
                  <td className={CELL}>
                    {right}/{o.quizCount}
                  </td>
                  <td className={CELL}>{rec?.completedAt ? formatShortDate(rec.completedAt) : "-"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

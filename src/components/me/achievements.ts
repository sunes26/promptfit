import { collectActiveDays, firstStreakReached, kstDay, streakOf } from "@/lib/progress/activity";
import type { ProgressState } from "@/lib/progress";
import type { MeCourse } from "./types";

/** 브라우저에 남은 학습 기록만으로 계산하는 성취 배지. 저장하지 않고 볼 때마다 다시 센다. */
export interface Achievement {
  id: string;
  title: string;
  /** 받았으면 무엇을 해냈는지, 아직이면 받는 조건 */
  description: string;
  earned: boolean;
  /** 받은 한국 날짜 "YYYY-MM-DD" (알 수 없으면 없음) */
  earnedDay?: string;
  /** 아직 못 받은 배지의 진행 정도 */
  progress?: { value: number; goal: number };
}

const LESSON_GOAL = 5;
const STREAK_GOALS = [3, 7, 30] as const;

/** 완료 시각을 한국 날짜로, 오래된 것부터. */
function completedDays(state: ProgressState): string[] {
  return Object.values(state.lessons)
    .flatMap((l) => (l.completedAt ? [l.completedAt] : []))
    .sort()
    .map(kstDay)
    .filter((d): d is string => d !== null);
}

function firstDay(isos: readonly string[]): string | undefined {
  const day = [...isos].sort()[0];
  return day ? (kstDay(day) ?? undefined) : undefined;
}

function lessonAchievements(state: ProgressState): Achievement[] {
  const done = completedDays(state);
  const passed = Object.values(state.lessons).flatMap((l) => (l.quizPassedAt ? [l.quizPassedAt] : []));
  return [
    done.length > 0
      ? { id: "first-lesson", title: "첫 강의 완료", description: "첫 강의를 끝까지 마쳤어요", earned: true, earnedDay: done[0] }
      : { id: "first-lesson", title: "첫 강의 완료", description: "강의 하나를 끝까지 마치면 받아요", earned: false },
    passed.length > 0
      ? { id: "first-quiz", title: "첫 퀴즈 통과", description: "확인 퀴즈를 처음 통과했어요", earned: true, earnedDay: firstDay(passed) }
      : { id: "first-quiz", title: "첫 퀴즈 통과", description: "확인 퀴즈를 통과하면 받아요", earned: false },
    done.length >= LESSON_GOAL
      ? {
          id: "lessons-5",
          title: `강의 ${LESSON_GOAL}개 완료`,
          description: `강의 ${LESSON_GOAL}개를 마쳤어요`,
          earned: true,
          earnedDay: done[LESSON_GOAL - 1],
        }
      : {
          id: "lessons-5",
          title: `강의 ${LESSON_GOAL}개 완료`,
          description: `강의 ${LESSON_GOAL}개를 마치면 받아요`,
          earned: false,
          progress: { value: done.length, goal: LESSON_GOAL },
        },
  ];
}

function streakAchievements(state: ProgressState, today: string): Achievement[] {
  // 시계가 앞서 간 기기에서 남은 미래 날짜로 배지를 주지 않는다.
  const days = collectActiveDays(state).filter((d) => d <= today);
  const { current } = streakOf(days, today);
  return STREAK_GOALS.map((goal) => {
    const reached = firstStreakReached(days, goal);
    const base = { id: `streak-${goal}`, title: `${goal}일 연속 학습` };
    return reached
      ? { ...base, description: `${goal}일 동안 매일 배웠어요`, earned: true, earnedDay: reached }
      : {
          ...base,
          description: `${goal}일 연속 배우면 받아요`,
          earned: false,
          progress: { value: Math.min(current, goal), goal },
        };
  });
}

/** 수료 배지는 기존 저장값(badges)을 그대로 쓴다. 아직 못 받은 건 공개된 코스만 보여 준다. */
function courseAchievements(state: ProgressState, courses: readonly MeCourse[]): Achievement[] {
  return courses.flatMap((course): Achievement[] => {
    const badge = state.badges[course.id];
    if (badge) {
      return [
        {
          id: `course-${course.id}`,
          title: `${course.title} 수료`,
          description: `${course.title}의 모든 강의를 마쳤어요`,
          earned: true,
          earnedDay: kstDay(badge.earnedAt) ?? undefined,
        },
      ];
    }
    if (!course.open) return [];
    return [
      {
        id: `course-${course.id}`,
        title: `${course.title} 수료`,
        description: `${course.title}를 모두 마치면 받아요`,
        earned: false,
      },
    ];
  });
}

/** 받은 배지를 먼저(받은 날 순), 그다음 아직 못 받은 배지를 정해진 순서로. */
export function deriveAchievements(
  state: ProgressState,
  courses: readonly MeCourse[],
  today: string,
): Achievement[] {
  const all = [...lessonAchievements(state), ...streakAchievements(state, today), ...courseAchievements(state, courses)];
  const earned = all.filter((a) => a.earned).sort((a, b) => (a.earnedDay ?? "9999").localeCompare(b.earnedDay ?? "9999"));
  return [...earned, ...all.filter((a) => !a.earned)];
}

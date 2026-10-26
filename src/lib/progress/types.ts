export type TabId = "concept" | "example" | "practice" | "quiz";

export interface LessonProgress {
  lessonId: string;
  courseId: string;
  tabsSeen: TabId[];
  quizPassedAt?: string;
  completedAt?: string;
  lastQuiz?: { answers: Record<string, string>; correctIds: string[]; at: string };
}

export interface LastPosition {
  lessonId: string;
  lessonSlug: string;
  lessonTitle: string;
  order: number;
  tab: TabId;
  at: string;
}

export interface BookmarkItem {
  type: "lesson" | "guide" | "prompt";
  id: string;
  href: string;
  title: string;
  at: string;
}

export interface ProgressState {
  version: 1;
  lessons: Record<string, LessonProgress>;
  /** key = courseId */
  lastPosition: Record<string, LastPosition>;
  /** key = courseId */
  badges: Record<string, { earnedAt: string }>;
  /** courseId 목록 */
  waitlist: string[];
  bookmarks: BookmarkItem[];
}

export interface LessonRef {
  id: string;
  slug: string;
  title: string;
  order: number;
}

export interface QuizResult {
  answers: Record<string, string>;
  correctIds: string[];
  allCorrect: boolean;
}

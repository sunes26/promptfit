/**
 * 값은 늘리기만 하고 지우지 않는다. 저장값 검사기(schema.ts)가 모르는 탭 값을 만나면
 * 저장된 진도 전체를 버리기 때문이다. today·check는 4칸 레이아웃(v2)용으로 먼저 선언해 둔 값이다.
 */
export type TabId = "concept" | "example" | "practice" | "quiz" | "today" | "check";

export interface LessonProgress {
  lessonId: string;
  courseId: string;
  tabsSeen: TabId[];
  quizPassedAt?: string;
  completedAt?: string;
  lastQuiz?: { answers: Record<string, string>; correctIds: string[]; at: string };
  /** 도달한 저장 지점 id (규격 v2) */
  savePoints?: string[];
  /** 확인 3분 기록 (규격 v2) */
  check?: { verified?: boolean; safeToUpload?: boolean; saved?: boolean; at: string };
  /** 서술형 질문 id → 자가 점검에서 체크한 요소 수 (규격 v2) */
  selfChecks?: Record<string, number>;
}

/** 확인 3분 체크 항목(저장하는 값). at은 저장소가 채운다. */
export type CheckPatch = Partial<Omit<NonNullable<LessonProgress["check"]>, "at">>;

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
  /**
   * 학습한 날(한국 날짜 "YYYY-MM-DD", 오름차순, 최대 400개). 강의 안 학습 행동이 있던 날을 기록한다.
   * 선택 필드라 옛 저장값에는 없을 수 있다.
   */
  activeDays?: string[];
}

export interface LessonRef {
  id: string;
  slug: string;
  title: string;
  order: number;
  /** 표시 번호("0", "M1"). 없으면 order로 표시한다. */
  code?: string;
  /** 선택 트랙은 수료 계산에 들어가지 않는다. 없으면 core. */
  track?: "core" | "optional";
  /** 이 강이 대신하는 옛 강 id. 읽을 때만 해석하고 저장값은 건드리지 않는다. */
  legacyIds?: readonly string[];
}

export interface QuizResult {
  answers: Record<string, string>;
  correctIds: string[];
  allCorrect: boolean;
}

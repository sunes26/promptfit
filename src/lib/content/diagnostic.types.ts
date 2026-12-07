/**
 * 레벨 진단의 화면용 모양. 서버·클라이언트가 함께 쓰므로 `server-only`를 쓰지 않는다.
 * 정답·점검 요소·규칙은 여기에 없고 `diagnostic.server.ts`만 읽는다.
 */

export interface PublicDiagnosticOption {
  id: string;
  text: string;
}

export interface PublicDiagnosticChoice {
  id: string;
  type: "choice";
  question: string;
  options: PublicDiagnosticOption[];
}

export interface PublicDiagnosticOpen {
  id: string;
  type: "open";
  question: string;
  placeholder?: string;
}

export type PublicDiagnosticQuestion = PublicDiagnosticChoice | PublicDiagnosticOpen;

export interface PublicDiagnostic {
  courseSlug: string;
  questions: PublicDiagnosticQuestion[];
}

/** 추천·꼭 볼 강 하나. 화면은 이 값으로 주소와 이름을 만든다. */
export interface DiagnosticLessonLink {
  lessonId: string;
  courseSlug: string;
  lessonSlug: string;
  /** "6강", "0번 카드" 같은 번호 표시 */
  label: string;
  title: string;
}

export interface DiagnosticChoiceFeedback {
  type: "choice";
  questionId: string;
  safety: boolean;
  correct: boolean;
  correctOptionId: string;
  explanation: string;
}

export interface DiagnosticOpenFeedback {
  type: "open";
  questionId: string;
  safety: boolean;
  correct: boolean;
  /** 점검 요소별로 내 글에 들어 있었는지 */
  checks: { label: string; hit: boolean }[];
  modelAnswers: string[];
  explanation: string;
}

export type DiagnosticItemFeedback = DiagnosticChoiceFeedback | DiagnosticOpenFeedback;

export interface DiagnosticResultData {
  /** 추천 시작 강. 강을 찾지 못하면 null */
  recommended: DiagnosticLessonLink | null;
  /** "추천 시작 강: 초급 6강부터" 같은 한 줄 */
  headline: string;
  /** 안전 문항 안내 또는 격려 문구 */
  message: string;
  /** 안전 문항을 헷갈렸을 때 꼭 볼 강(강 순서대로). 없으면 빈 배열 */
  mustSee: DiagnosticLessonLink[];
  items: DiagnosticItemFeedback[];
  correctCount: number;
  total: number;
  wrongSafety: boolean;
}

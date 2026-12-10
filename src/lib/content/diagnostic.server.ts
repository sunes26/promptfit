import "server-only";
import { lessonLabel } from "@/components/learn/lesson-label";
import { readJson } from "./files";
import { memoizeInProduction } from "./memo";
import { getCourse, getLessons, type PublicLesson } from "./index";
import { evaluateAnswers, type ItemScore } from "./diagnostic.score";
import { diagnosticSchema, type DiagnosticData } from "./diagnostic.schema";
import type {
  DiagnosticItemFeedback,
  DiagnosticLessonLink,
  DiagnosticResultData,
  PublicDiagnostic,
  PublicDiagnosticQuestion,
} from "./diagnostic.types";

/** 정답·점검 요소·규칙은 이 모듈에서만 읽는다. 클라이언트 번들에 들어가면 빌드가 실패한다(server-only). */
export const DIAGNOSTIC_FILE = "diagnostic/diagnostic.json";

// 요청마다 JSON을 읽고 zod로 검증하지 않도록 운영에서는 한 번만 읽는다(호출자에게는 복사본을 준다).
export const getDiagnostic: () => DiagnosticData = memoizeInProduction(() =>
  readJson(DIAGNOSTIC_FILE, diagnosticSchema),
);

/** 화면에 보내도 되는 것만: 문제·보기·입력 안내. 정답, 성과, 안전 여부, 규칙은 뺀다. */
export function getPublicDiagnostic(): PublicDiagnostic {
  const data = getDiagnostic();
  return {
    courseSlug: data.course,
    questions: data.questions.map((q): PublicDiagnosticQuestion =>
      q.type === "open"
        ? {
            id: q.id,
            type: "open",
            question: q.question,
            ...(q.placeholder ? { placeholder: q.placeholder } : {}),
          }
        : { id: q.id, type: "choice", question: q.question, options: q.options.map((o) => ({ ...o })) },
    ),
  };
}

/** 사이트맵의 lastModified용. */
export function getDiagnosticLastVerified(): string {
  return getDiagnostic().lastVerified;
}

function toLink(lesson: PublicLesson): DiagnosticLessonLink {
  return {
    lessonId: lesson.id,
    courseSlug: lesson.course,
    lessonSlug: lesson.slug,
    label: lessonLabel({ order: lesson.order, code: lesson.code, track: lesson.track }),
    title: lesson.title,
  };
}

/** "3강", "4강", "13강" → "3·4·13강". 번호 형식이 섞이면 이름을 그대로 "·"로 잇는다. */
export function joinLessonLabels(labels: readonly string[]): string {
  if (labels.length > 0 && labels.every((l) => /^\d+강$/.test(l))) {
    return `${labels.map((l) => l.slice(0, -1)).join("·")}강`;
  }
  return labels.join("·");
}

function feedbackOf(item: ItemScore): DiagnosticItemFeedback {
  const q = item.question;
  if (q.type === "open") {
    return {
      type: "open",
      questionId: q.id,
      safety: q.safety,
      correct: item.correct,
      checks: item.checks ?? [],
      modelAnswers: q.modelAnswers,
      explanation: q.explanation,
    };
  }
  return {
    type: "choice",
    questionId: q.id,
    safety: q.safety,
    correct: item.correct,
    correctOptionId: q.answerId,
    explanation: q.explanation,
  };
}

const SAFETY_ALL_GOOD =
  "안전과 관련된 문항은 모두 잘 짚으셨어요. 추천은 참고일 뿐이라 어느 강이든 바로 들어갈 수 있어요.";
const SAFETY_FALLBACK = "안전과 관련해 헷갈린 곳이 있었어요. 안전 강의를 먼저 꼭 보세요.";

/**
 * 답을 채점해 결과를 만든다. 코스에 아직 없는 강 id는 건너뛰고(원고가 쓰이는 중일 수 있다),
 * 추천 시작 강을 못 찾으면 코스의 첫 강으로 대신한다. 통과 여부를 가르는 판정은 하지 않는다.
 */
export function buildDiagnosticResult(
  data: DiagnosticData,
  answers: Readonly<Record<string, string>>,
  lessons: readonly PublicLesson[],
  courseLevel: string,
): DiagnosticResultData {
  const evaluation = evaluateAnswers(data, answers);
  const byId = new Map(lessons.map((l) => [l.id, l]));
  const first = [...lessons].sort((a, b) => a.order - b.order)[0];

  const startLesson = (evaluation.startLessonId ? byId.get(evaluation.startLessonId) : undefined) ?? first;
  const recommended = startLesson ? toLink(startLesson) : null;

  const mustSee = evaluation.mustSeeIds
    .flatMap((id) => {
      const lesson = byId.get(id);
      return lesson ? [lesson] : [];
    })
    .sort((a, b) => a.order - b.order)
    .map(toLink);

  const wrongSafety = evaluation.facts.wrongSafety;
  const message = !wrongSafety
    ? SAFETY_ALL_GOOD
    : mustSee.length > 0
      ? `점수와 관계없이 ${joinLessonLabels(mustSee.map((l) => l.label))}은 꼭 보세요. 안전과 관련된 강이에요.`
      : SAFETY_FALLBACK;

  return {
    recommended,
    headline: recommended
      ? `추천 시작 강: ${courseLevel} ${recommended.label}부터`
      : "추천 시작 강을 찾지 못했어요. 코스 목록에서 처음부터 시작해 보세요.",
    message,
    mustSee,
    items: evaluation.items.map(feedbackOf),
    correctCount: evaluation.correctCount,
    total: data.questions.length,
    wrongSafety,
  };
}

/** 저장소에서 진단 데이터와 코스의 강을 읽어 결과를 만든다. */
export function gradeDiagnostic(answers: Readonly<Record<string, string>>): DiagnosticResultData {
  const data = getDiagnostic();
  const level = getCourse(data.course)?.level ?? "초급";
  return buildDiagnosticResult(data, answers, getLessons(data.course), level);
}

/** 진단이 가리키는 강 id가 모두 실제 공개된 강인지 보는 점검용(원고가 다 쓰인 뒤 테스트가 쓴다). */
export function getDiagnosticLessonIds(): string[] {
  const data = getDiagnostic();
  return getLessons(data.course).map((l) => l.id);
}

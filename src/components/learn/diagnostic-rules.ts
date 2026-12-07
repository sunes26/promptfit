import { DIAGNOSTIC_UNSURE } from "@/lib/content/diagnostic.constants";
import type { PublicDiagnosticQuestion } from "@/lib/content/diagnostic.types";

/** 화면 안에서만 쓰는 입력. 수행형 글은 채점 요청에만 실리고 저장하지 않는다. */
export interface DiagnosticDraft {
  /** 객관식: 고른 보기 id 또는 "dk"(잘 모르겠어요) */
  picked?: string;
  /** 수행형: 쓴 글 */
  text: string;
  /** 수행형: 쓰지 않고 "잘 모르겠어요"를 골랐는가 */
  unsure: boolean;
}

export type DiagnosticDrafts = Readonly<Record<string, DiagnosticDraft>>;

export const EMPTY_DIAGNOSTIC_DRAFT: DiagnosticDraft = { text: "", unsure: false };

export function isDiagnosticAnswered(q: PublicDiagnosticQuestion, draft: DiagnosticDraft | undefined): boolean {
  if (!draft) return false;
  return q.type === "open" ? draft.unsure || draft.text.trim() !== "" : draft.picked !== undefined;
}

export function allDiagnosticAnswered(
  questions: readonly PublicDiagnosticQuestion[],
  drafts: DiagnosticDrafts,
): boolean {
  return questions.every((q) => isDiagnosticAnswered(q, drafts[q.id]));
}

export function countDiagnosticAnswered(
  questions: readonly PublicDiagnosticQuestion[],
  drafts: DiagnosticDrafts,
): number {
  return questions.filter((q) => isDiagnosticAnswered(q, drafts[q.id])).length;
}

/** 채점 요청 본문. 모르겠다고 한 문항도 키는 보낸다(서버는 빈 제출을 막는다). */
export function buildDiagnosticPayload(
  questions: readonly PublicDiagnosticQuestion[],
  drafts: DiagnosticDrafts,
): Record<string, string> {
  return Object.fromEntries(
    questions.map((q): [string, string] => {
      const d = drafts[q.id] ?? EMPTY_DIAGNOSTIC_DRAFT;
      if (q.type === "open") return [q.id, d.unsure ? "" : d.text.trim()];
      return [q.id, d.picked ?? DIAGNOSTIC_UNSURE];
    }),
  );
}

"use client";

import Link from "next/link";
import { usePrefs } from "@/lib/prefs";
import { lessonLabel } from "./lesson-label";

/** 번호 표시에 필요한 강 정보(서버 페이지가 넘긴다). */
export interface DiagnosticLessonRef {
  id: string;
  order: number;
  code?: string;
  track?: "core" | "optional";
}

export interface DiagnosticEntryProps {
  lessons: readonly DiagnosticLessonRef[];
  className?: string;
}

const LINK = "font-semibold text-accent-strong underline underline-offset-4";

/**
 * 레벨 진단으로 들어가는 작은 링크. 이 기기에 진단 결과가 있으면 "진단 결과: 6강부터"를 함께 보여 준다.
 * 서버 렌더와 첫 화면은 결과가 없는 모양이고, 하이드레이션 뒤 저장된 값으로 바뀐다.
 */
export function DiagnosticEntry({ lessons, className }: DiagnosticEntryProps) {
  const { diagnostic } = usePrefs();
  const start = diagnostic ? lessons.find((l) => l.id === diagnostic.startLessonId) : undefined;

  return (
    <p className={className ?? "text-body-sm text-text-secondary"}>
      {start ? (
        <>
          진단 결과: {lessonLabel(start)}부터{" "}
          <Link href="/courses/diagnostic" className={LINK}>
            다시 해 보기
          </Link>
        </>
      ) : (
        <>
          어디부터 시작할지 모르겠다면{" "}
          <Link href="/courses/diagnostic" className={LINK}>
            내 수준 알아보기 (5문항, 약 2분)
          </Link>
        </>
      )}
    </p>
  );
}

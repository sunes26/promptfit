"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { LessonRef } from "@/lib/progress";

export interface LessonContextValue {
  courseId: string;
  lesson: LessonRef;
  /** 프런트매터 savePoints (id → 표시 이름) */
  savePoints: readonly { id: string; label: string }[];
}

const LessonContext = createContext<LessonContextValue | null>(null);

/**
 * v2 본문 부품(<SavePoint>, 확인 3분 기록)이 지금 보는 강의를 알게 하는 공급자.
 * MDX 본문은 서버에서 렌더되므로 강의 id를 prop으로 일일이 넘기지 않고 이 맥락으로 받는다.
 */
export function LessonProvider({ value, children }: { value: LessonContextValue; children: ReactNode }) {
  return <LessonContext.Provider value={value}>{children}</LessonContext.Provider>;
}

/** 공급자 밖(예: 미리보기)이면 null. 부품은 null이면 저장 없이 모양만 그린다. */
export function useLessonContext(): LessonContextValue | null {
  return useContext(LessonContext);
}

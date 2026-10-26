"use client";

import { useMemo } from "react";
import { useProgress } from "@/lib/progress/hooks";
import { deriveCourseView, type CourseProgressInput, type CourseView } from "./course-progress";

/** 서버 렌더와 첫 클라이언트 렌더에서는 빈 진도로 계산되어 손님 화면과 같다. */
export function useCourseProgress(input: CourseProgressInput): CourseView {
  const state = useProgress();
  return useMemo(() => deriveCourseView(state, input), [state, input]);
}

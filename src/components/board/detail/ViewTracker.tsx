"use client";

import { useEffect, useRef } from "react";
import { recordViewAction } from "@/app/board/actions";

/** 글 화면이 열리면 조회수를 한 번 올린다(같은 사람은 서버가 쿠키로 24시간에 한 번만 센다). 화면에는 아무것도 그리지 않는다. */
export function ViewTracker({ postId }: { postId: number }) {
  const recorded = useRef<number | null>(null);

  useEffect(() => {
    if (recorded.current === postId) return;
    recorded.current = postId;
    // 조회수는 대략치라 실패해도 조용히 넘긴다.
    recordViewAction(postId).catch(() => undefined);
  }, [postId]);

  return null;
}

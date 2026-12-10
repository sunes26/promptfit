"use client";

import { useEffect, useRef } from "react";
import { boardViewApiPath } from "@/lib/board/constants";

/**
 * 글 화면이 열리면 조회수를 한 번 올린다(같은 사람은 서버가 쿠키로 24시간에 한 번만 센다). 화면에는 아무것도 그리지 않는다.
 * 서버 액션이 아니라 API 호출이다: 서버 액션이 쿠키를 쓰면 Next가 글 화면 전체를 서버에서 다시 그리기 때문이다.
 */
export function ViewTracker({ postId }: { postId: number }) {
  const recorded = useRef<number | null>(null);

  useEffect(() => {
    if (recorded.current === postId) return;
    recorded.current = postId;
    // 조회수는 대략치라 실패해도 조용히 넘긴다. keepalive: 곧바로 다른 화면으로 넘어가도 요청이 끊기지 않는다.
    fetch(boardViewApiPath(postId), { method: "POST", keepalive: true, credentials: "same-origin" }).catch(() => undefined);
  }, [postId]);

  return null;
}

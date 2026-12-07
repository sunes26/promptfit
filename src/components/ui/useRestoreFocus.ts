"use client";

import { useEffect, useRef } from "react";

/** 닫힐 때 초점을 돌려받을 요소를 그때그때 찾는 함수. 못 찾으면 null */
export type RestoreTarget = () => HTMLElement | null;

/**
 * open이 true가 될 때 초점이 있던 요소를 기억해 두었다가,
 * open이 false가 되거나 언마운트되면 그 요소로 초점을 되돌린다(아직 문서에 있을 때만).
 * getTarget을 주면 닫는 순간 그 함수가 돌려준 요소를 먼저 쓰고, 없을 때만 기억해 둔 요소를 쓴다
 * (비모달 서랍에서 다른 카드로 바꿔 연 뒤에도 지금 보는 카드로 돌아오게 한다).
 * 효과는 선언 순서대로 돌므로, 초점을 옮기는 훅보다 먼저 불러야 한다.
 */
export function useRestoreFocus(open: boolean, getTarget?: RestoreTarget): void {
  const targetRef = useRef<RestoreTarget | undefined>(getTarget);
  useEffect(() => {
    targetRef.current = getTarget;
  });

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      const current = targetRef.current?.() ?? null;
      const target = current?.isConnected ? current : opener;
      if (target && target.isConnected) target.focus({ preventScroll: true });
    };
  }, [open]);
}

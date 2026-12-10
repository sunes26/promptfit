"use client";

import { useEffect, useRef } from "react";

/** 닫힐 때 초점을 돌려받을 요소를 그때그때 찾는 함수. 못 찾으면 null */
export type RestoreTarget = () => HTMLElement | null;

/** 클릭 직후 열린 창만 그 클릭을 여는 요소로 본다(오래된 클릭으로 엉뚱한 곳에 초점을 주지 않게) */
const RECENT_CLICK_MS = 1000;
const ACTIVATABLE = "button, a[href], input, select, textarea, summary, [tabindex]";

let lastActivated: { element: HTMLElement; at: number } | null = null;
let tracking = false;

function rememberActivated(event: Event): void {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const element = target.closest<HTMLElement>(ACTIVATABLE);
  if (element) lastActivated = { element, at: Date.now() };
}

/**
 * Safari·macOS는 버튼을 눌러도 초점을 주지 않아, 창이 열릴 때 activeElement가 body일 수 있다.
 * 그래서 문서 전체에서 마지막으로 누른 요소를 (캡처 단계에서) 기억해 두고, 초점이 없을 때 대신 쓴다.
 */
function ensureTracking(): void {
  if (tracking || typeof document === "undefined") return;
  tracking = true;
  document.addEventListener("pointerdown", rememberActivated, true);
  document.addEventListener("click", rememberActivated, true);
}

// 창을 여는 클릭이 이 훅을 쓰는 부품이 처음 그려지기 전에 일어날 수도 있으므로, 불러오는 즉시 시작한다
ensureTracking();

/** 열리는 순간의 여는 요소: 초점이 있는 요소, 없으면 방금 누른 요소 */
function findOpener(): HTMLElement | null {
  const active = document.activeElement;
  if (active instanceof HTMLElement && active !== document.body) return active;
  if (lastActivated && Date.now() - lastActivated.at <= RECENT_CLICK_MS && lastActivated.element.isConnected) {
    return lastActivated.element;
  }
  return null;
}

/**
 * open이 true가 될 때 초점이 있던 요소(없으면 방금 누른 요소)를 기억해 두었다가,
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
  useEffect(ensureTracking, []);

  useEffect(() => {
    if (!open) return;
    const opener = findOpener();
    return () => {
      const current = targetRef.current?.() ?? null;
      const target = current?.isConnected ? current : opener;
      if (target && target.isConnected) target.focus({ preventScroll: true });
    };
  }, [open]);
}

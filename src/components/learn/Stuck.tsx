"use client";

import { LifeBuoy } from "lucide-react";
import type { ReactNode } from "react";

export const STUCK_ID = "lesson-stuck";

/** 해 보기 맨 위의 상시 링크. 눌러서 "막힐 때" 상자로 내려가 포커스를 준다. */
export function StuckLink() {
  function go() {
    const box = document.getElementById(STUCK_ID);
    if (!box) return;
    box.scrollIntoView({ block: "center" });
    box.focus({ preventScroll: true });
  }
  return (
    <button
      type="button"
      onClick={go}
      className="link my-2 inline-flex min-h-11 items-center gap-2 text-body-sm font-bold"
    >
      <LifeBuoy aria-hidden="true" size={18} />
      막혔나요? 막힐 때 상자 보기
    </button>
  );
}

/** 자주 막히는 곳과 대처. 해 보기 탭 맨 아래에 놓인다. */
export function Stuck({ children }: { children?: ReactNode }) {
  return (
    <aside
      id={STUCK_ID}
      tabIndex={-1}
      aria-labelledby={`${STUCK_ID}-title`}
      className="mt-10 scroll-mt-24 rounded-card bg-warning-weak px-6 py-5 outline-none focus-visible:outline-2 focus-visible:outline-accent"
    >
      <h3 id={`${STUCK_ID}-title`} className="mb-3 mt-0 text-body font-bold text-warning-strong">
        막힐 때
      </h3>
      <div className="text-body-sm font-medium leading-[1.6] text-text-primary [&>p]:m-0 [&>p+p]:mt-3 [&>ul]:my-2">
        {children}
      </div>
    </aside>
  );
}

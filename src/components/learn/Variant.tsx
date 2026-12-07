import type { ReactNode } from "react";

export interface VariantProps {
  who: "work" | "life";
  children?: ReactNode;
}

const LABEL = { work: "직장에서 쓴다면", life: "생활에서 쓴다면" } as const;

/** 같은 실습의 직장 버전·생활 버전. 해 보기 안에서 쓴다. */
export function Variant({ who, children }: VariantProps) {
  return (
    <div
      data-variant={who}
      className="my-5 rounded-card border border-border-default bg-bg-surface px-5 py-4 [&>p:first-of-type]:mt-0 [&>p:last-child]:mb-0"
    >
      <p className="m-0 mb-2 text-label font-bold text-teal-strong">{LABEL[who]}</p>
      {children}
    </div>
  );
}

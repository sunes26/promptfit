"use client";

import { useEffect, useState } from "react";
import { cn } from "@/components/ui/cn";

export interface TocItem {
  readonly id: string;
  readonly label: string;
}

interface LegalTocProps {
  readonly sections: readonly TocItem[];
  readonly className?: string;
}

/** 화면 위쪽 1/3 띠에 들어온 조항을 현재 위치로 본다. */
const ROOT_MARGIN = "-15% 0px -70% 0px";

function useActiveSection(ids: readonly string[]): string | undefined {
  const [active, setActive] = useState<string | undefined>(ids[0]);
  const key = ids.join("|");

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const targets = key
      .split("|")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: ROOT_MARGIN },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [key]);

  return active;
}

/** 34:149 오른쪽 목차. 지금 읽는 조항에 파란 막대를 붙인다(움직임 없음). */
export function LegalToc({ sections, className }: LegalTocProps) {
  const active = useActiveSection(sections.map((s) => s.id));
  return (
    <nav aria-label="목차" className={className}>
      <p className="text-caption font-bold leading-none text-text-tertiary">목차</p>
      <ol className="mt-2">
        {sections.map((s) => {
          const current = s.id === active;
          return (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                aria-current={current ? "location" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-2.5 text-caption leading-snug",
                  current ? "font-bold text-accent-strong" : "text-text-secondary hover:text-text-primary",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn("h-[18px] w-[3px] shrink-0 rounded-[2px]", current ? "bg-accent" : "bg-border-default")}
                />
                {s.label}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

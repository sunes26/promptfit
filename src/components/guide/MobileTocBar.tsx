"use client";

import { useState } from "react";
import { ArrowUp, ChevronDown } from "lucide-react";
import clsx from "clsx";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ReadingProgress } from "./ReadingProgress";
import type { TocItem } from "./TocList";
import { scrollToHeading, scrollToTop, useTocTracking } from "./useTocTracking";

export interface MobileTocBarProps {
  headings: readonly TocItem[];
  articleId: string;
  /** 바깥 여백 등 */
  className?: string;
}

/** 붙어 따라오는 목차 막대의 위치: 고정 머리줄(모바일 64px, 768px 이상 76px) + 8px 틈. */
const HEADER_PX = { mobile: 64, tablet: 76 } as const;
const BAR_GAP_PX = 8;
const BAR_PX = 48;

/** 머리글이 머리줄·목차 막대에 가려지지 않게 하는 스크롤 여백. */
export function tocScrollOffset(isTablet: boolean): number {
  const header = isTablet ? HEADER_PX.tablet : HEADER_PX.mobile;
  return header + BAR_GAP_PX + BAR_PX + 16;
}

function currentScrollOffset(): number {
  return tocScrollOffset(window.matchMedia("(min-width: 768px)").matches);
}

const SHEET_CLOSE_MS = 60;

/**
 * 모바일 목차 막대(시안 36:85). 글 머리 아래 제자리에 있다가 스크롤하면 머리줄 아래에 붙어 따라오고,
 * 누르면 목차 시트가 열린다.
 */
export function MobileTocBar({ headings, articleId, className }: MobileTocBarProps) {
  const [open, setOpen] = useState(false);
  const { activeId, percent } = useTocTracking(
    headings.map((h) => h.id),
    articleId,
  );
  if (headings.length === 0) return null;

  const current = headings.find((h) => h.id === activeId) ?? headings[0];
  const value = Math.min(100, Math.max(0, Math.round(percent)));

  function close(): void {
    setOpen(false);
  }

  // 배경 스크롤 잠금이 풀린 뒤에 움직여야 하므로 시트를 닫고 한 박자 뒤에 이동한다.
  function go(action: () => void): void {
    close();
    window.setTimeout(action, SHEET_CLOSE_MS);
  }

  return (
    <>
      <div
        className={clsx(
          "sticky top-[72px] z-20 overflow-hidden rounded-button bg-bg-surface md:top-[84px] lg:hidden",
          className,
        )}
      >
        <button
          type="button"
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="flex min-h-12 w-full items-center gap-3 px-4 text-left text-caption"
        >
          <span className="shrink-0 font-bold text-text-secondary">목차</span>
          <span aria-hidden="true" className="shrink-0 text-text-disabled">
            ·
          </span>
          <span className="min-w-0 flex-1 truncate font-bold text-text-primary">{current?.text}</span>
          <span className="shrink-0 tabular-nums text-text-secondary">{value}%</span>
          <ChevronDown aria-hidden="true" size={18} strokeWidth={1.75} className="shrink-0 text-text-secondary" />
        </button>
        <ReadingProgress percent={percent} className="absolute inset-x-0 bottom-0" />
      </div>

      <BottomSheet open={open} onClose={close} title="이 글의 목차" meta={`${value}% 읽음`}>
        <ol>
          {headings.map((item) => {
            const active = item.id === current?.id;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={active ? "location" : undefined}
                  onClick={(event) => {
                    event.preventDefault();
                    go(() => scrollToHeading(item.id, currentScrollOffset()));
                  }}
                  className={clsx(
                    "flex min-h-11 items-center py-2 pr-2 text-body-sm leading-snug",
                    item.level === 3 ? "pl-7" : "pl-4",
                    active
                      ? "border-l-2 border-accent bg-accent-weak font-semibold text-accent-strong"
                      : "border-l border-border-default text-text-secondary",
                  )}
                >
                  {item.text}
                </a>
              </li>
            );
          })}
        </ol>
        <a
          href="#top"
          onClick={(event) => {
            event.preventDefault();
            go(scrollToTop);
          }}
          className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-caption text-text-secondary"
        >
          <ArrowUp aria-hidden="true" strokeWidth={1.75} className="size-4" />
          맨 위로
        </a>
      </BottomSheet>
    </>
  );
}

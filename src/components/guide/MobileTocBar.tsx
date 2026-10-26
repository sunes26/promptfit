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
}

/** 고정 머리줄(56px) + 목차 막대(48px). 글 머리글이 가려지지 않게 하는 여백. */
const SCROLL_OFFSET = 56 + 48 + 16;
const SHEET_CLOSE_MS = 60;

/**
 * 모바일 목차 막대. 머리줄 바로 아래에 고정(레이아웃을 밀지 않음)되고,
 * 누르면 목차 시트가 열린다. 자리는 페이지가 위쪽 여백으로 미리 잡아 둔다.
 */
export function MobileTocBar({ headings, articleId }: MobileTocBarProps) {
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
      <div className="fixed inset-x-0 top-14 z-20 border-b border-border-default bg-bg-page md:top-[68px] lg:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="flex h-12 w-full items-center gap-3 px-5 text-left text-body-sm"
        >
          <span className="shrink-0 text-caption text-text-secondary">목차</span>
          <span className="min-w-0 flex-1 truncate font-semibold text-text-primary">{current?.text}</span>
          <span className="shrink-0 tabular-nums text-caption text-text-secondary">{value}%</span>
          <ChevronDown aria-hidden="true" size={20} strokeWidth={1.75} className="shrink-0 text-text-secondary" />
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
                    go(() => scrollToHeading(item.id, SCROLL_OFFSET));
                  }}
                  className={clsx(
                    "flex min-h-11 items-center border-l py-2 pr-2 text-body-sm leading-snug",
                    item.level === 3 ? "pl-7" : "pl-4",
                    active
                      ? "border-l-2 border-accent bg-accent-weak font-semibold text-accent"
                      : "border-border-default text-text-secondary",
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

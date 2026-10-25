"use client";

import { Check } from "lucide-react";
import { useRef, type KeyboardEvent, type ReactNode } from "react";
import clsx from "clsx";

export interface LessonTab {
  id: string;
  label: string;
  /** PC 폭에서만 라벨 뒤에 붙는 보조 글자 (예: "3문항") */
  detail?: string;
  done?: boolean;
}

export interface LessonTabsProps {
  tabs: readonly LessonTab[];
  activeId: string;
  onChange: (id: string) => void;
  /** 탭 id → 패널 내용. 모든 패널이 DOM에 있고 비활성 패널은 hidden 처리된다. */
  panels: Readonly<Record<string, ReactNode>>;
  ariaLabel?: string;
  idPrefix?: string;
}

export function LessonTabs({
  tabs,
  activeId,
  onChange,
  panels,
  ariaLabel = "강의 단계",
  idPrefix = "lesson",
}: LessonTabsProps) {
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  function move(nextIndex: number) {
    const next = tabs[(nextIndex + tabs.length) % tabs.length];
    if (!next) return;
    onChange(next.id);
    tabRefs.current[next.id]?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    switch (event.key) {
      case "ArrowRight":
        event.preventDefault();
        move(index + 1);
        break;
      case "ArrowLeft":
        event.preventDefault();
        move(index - 1);
        break;
      case "Home":
        event.preventDefault();
        move(0);
        break;
      case "End":
        event.preventDefault();
        move(tabs.length - 1);
        break;
      default:
    }
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex border-b border-border-default md:gap-2"
      >
        {tabs.map((tab, index) => {
          const active = tab.id === activeId;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[tab.id] = node;
              }}
              type="button"
              role="tab"
              id={`${idPrefix}-tab-${tab.id}`}
              aria-selected={active}
              aria-controls={`${idPrefix}-panel-${tab.id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={clsx(
                "-mb-px inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-2 text-body-sm md:flex-none md:px-5",
                active
                  ? "border-accent font-semibold text-accent"
                  : "border-transparent text-text-secondary hover:text-text-primary",
              )}
            >
              {tab.done ? (
                <Check
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="size-[18px] shrink-0 text-success"
                />
              ) : null}
              <span>{tab.label}</span>
              {tab.detail ? <span className="hidden md:inline">{tab.detail}</span> : null}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${idPrefix}-panel-${tab.id}`}
          aria-labelledby={`${idPrefix}-tab-${tab.id}`}
          hidden={tab.id !== activeId}
          className="pt-6"
        >
          {panels[tab.id]}
        </div>
      ))}
    </div>
  );
}

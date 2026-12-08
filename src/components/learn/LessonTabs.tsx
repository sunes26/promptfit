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
    <div className="@container">
      {/* 칸 폭이 16rem 아래(글자 150%쯤)면 2x2로 접는다. rem 기준이라 글자가 커질 때만 바뀐다. */}
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="grid grid-cols-4 border-b border-border-default @max-[16rem]:grid-cols-2 md:flex md:flex-wrap md:gap-2"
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
                "relative -mb-px inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-2 text-body-sm md:flex-none md:px-5",
                active
                  ? "border-accent font-bold text-accent-strong"
                  : "border-transparent text-text-secondary hover:text-text-primary",
              )}
            >
              {/* PC에서는 체크 자리를 늘 비워 두고, 모바일에서는 모서리에 띄워서 진도가 붙어도 글자가 밀리지 않는다. */}
              <Check
                aria-hidden="true"
                strokeWidth={1.75}
                className={clsx(
                  "size-3.5 shrink-0 text-teal-strong md:static md:size-[18px]",
                  tab.done ? "absolute right-1 top-1.5" : "hidden md:invisible md:block",
                )}
              />
              <span>{tab.label}</span>
              {tab.done ? <span className="sr-only">, 완료</span> : null}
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

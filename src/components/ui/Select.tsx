"use client";

import { useEffect, useId, useRef } from "react";
import { Check, ChevronDown } from "lucide-react";
import clsx from "clsx";
import { Field, controlBorder } from "./Field";
import { useSelectState } from "./useSelectState";
import type { SelectOption } from "./selectLogic";

export type { SelectOption } from "./selectLogic";

export interface SelectProps {
  label: string;
  hint?: string;
  error?: string;
  fieldClassName?: string;
  className?: string;
  id?: string;
  /** 지정하면 폼 제출용 hidden input이 함께 렌더된다 */
  name?: string;
  required?: boolean;
  disabled?: boolean;
  options: readonly SelectOption[];
  /** 값이 비었을 때 표시하는 안내 문구(연한 회색) */
  placeholder?: string;
  /** 제어 모드 */
  value?: string;
  /** 비제어 모드 초기값 */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

function triggerClass(open: boolean, hasError: boolean, extra?: string): string {
  const border = hasError ? controlBorder(true) : open ? "border-accent" : "border-border-strong";
  return clsx(
    "flex h-12 w-full items-center justify-between gap-2 rounded-control border bg-bg-card px-4 text-left",
    "text-body-sm text-text-primary break-keep transition-colors",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    "disabled:cursor-not-allowed disabled:bg-bg-surface disabled:text-text-disabled",
    border,
    extra,
  );
}

/**
 * 커스텀 드롭다운 (WAI-ARIA select-only combobox 패턴).
 * 포커스는 항상 버튼에 두고 aria-activedescendant로 활성 항목을 알린다.
 */
export function Select({
  label,
  hint,
  error,
  fieldClassName,
  className,
  id,
  name,
  required,
  disabled,
  options,
  placeholder,
  value,
  defaultValue,
  onValueChange,
}: SelectProps) {
  const state = useSelectState({ options, value, defaultValue, disabled, onValueChange });
  const { open, activeIndex, selectedOption } = state;
  const listRef = useRef<HTMLUListElement>(null);
  const uid = useId();

  // 키보드로 활성 항목이 바뀌면 목록 안에서 보이게 스크롤
  useEffect(() => {
    if (!open) return;
    listRef.current?.children[activeIndex]?.scrollIntoView?.({ block: "nearest" });
  }, [open, activeIndex]);

  return (
    <Field label={label} id={id} required={required} hint={hint} error={error} className={fieldClassName}>
      {(control) => {
        const listId = `${control.id}-listbox`;
        const optionId = (index: number) => `${control.id}-${uid}-opt-${index}`;
        return (
          <div
            ref={state.rootRef}
            className="relative"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) state.close();
            }}
          >
            {name ? <input type="hidden" name={name} value={state.currentValue} disabled={disabled} /> : null}
            <button
              {...control}
              type="button"
              role="combobox"
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-controls={open ? listId : undefined}
              aria-activedescendant={open && activeIndex >= 0 ? optionId(activeIndex) : undefined}
              disabled={disabled}
              onClick={state.toggle}
              onKeyDown={state.onKeyDown}
              className={triggerClass(open, Boolean(error), className)}
            >
              <span className={clsx("truncate", !selectedOption && "text-text-placeholder")}>
                {selectedOption?.label ?? placeholder ?? ""}
              </span>
              <ChevronDown
                size={20}
                strokeWidth={1.75}
                aria-hidden="true"
                className={clsx("shrink-0 text-text-secondary transition-transform", open && "rotate-180")}
              />
            </button>
            {open ? (
              <ul
                ref={listRef}
                id={listId}
                role="listbox"
                aria-label={label}
                // 항목을 눌러도 버튼이 포커스를 잃지 않게 한다
                onMouseDown={(event) => event.preventDefault()}
                className="absolute inset-x-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-control border border-border-strong bg-bg-card py-1 shadow-popover"
              >
                {options.map((option, index) => (
                  <SelectItem
                    key={option.value}
                    id={optionId(index)}
                    option={option}
                    selected={option.value === state.currentValue}
                    active={index === activeIndex}
                    onHover={() => !option.disabled && state.setActiveIndex(index)}
                    onChoose={() => state.choose(index)}
                  />
                ))}
              </ul>
            ) : null}
          </div>
        );
      }}
    </Field>
  );
}

interface SelectItemProps {
  id: string;
  option: SelectOption;
  selected: boolean;
  active: boolean;
  onHover: () => void;
  onChoose: () => void;
}

function SelectItem({ id, option, selected, active, onHover, onChoose }: SelectItemProps) {
  return (
    <li
      id={id}
      role="option"
      aria-selected={selected}
      aria-disabled={option.disabled || undefined}
      onMouseMove={onHover}
      onClick={onChoose}
      className={clsx(
        "flex min-h-11 cursor-pointer items-center justify-between gap-2 px-4 py-2 text-body-sm break-keep",
        active && "bg-bg-surface",
        selected ? "font-bold text-accent-strong" : "text-text-primary",
        option.disabled && "cursor-not-allowed text-text-disabled",
      )}
    >
      <span>{option.label}</span>
      {selected ? <Check size={18} strokeWidth={2} aria-hidden="true" className="shrink-0" /> : null}
    </li>
  );
}

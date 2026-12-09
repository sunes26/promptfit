"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  findTypeahead,
  firstEnabled,
  initialActive,
  isEnabled,
  lastEnabled,
  stepEnabled,
  type SelectOption,
} from "./selectLogic";

const TYPEAHEAD_RESET_MS = 600;

interface UseSelectStateArgs {
  options: readonly SelectOption[];
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  onValueChange?: (value: string) => void;
}

/** Select의 열림·활성 항목·선택값 상태와 키보드 처리. 제어/비제어 모두 지원. */
export function useSelectState({ options, value, defaultValue = "", disabled, onValueChange }: UseSelectStateArgs) {
  const [innerValue, setInnerValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", timer: 0 });

  const currentValue = value ?? innerValue;
  const selectedOption = options.find((option) => option.value === currentValue);

  const openList = useCallback(() => {
    if (disabled) return;
    setActiveIndex(initialActive(options, currentValue));
    setOpen(true);
  }, [disabled, options, currentValue]);

  const close = useCallback(() => setOpen(false), []);

  const choose = useCallback(
    (index: number) => {
      if (!isEnabled(options, index)) return;
      const next = options[index].value;
      if (value === undefined) setInnerValue(next);
      onValueChange?.(next);
      setOpen(false);
    },
    [options, value, onValueChange],
  );

  // 바깥을 누르면 닫기 (포커스 이동은 root의 onBlur가 처리)
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    const state = typed.current;
    return () => window.clearTimeout(state.timer);
  }, []);

  const jumpByTyping = (key: string) => {
    const state = typed.current;
    window.clearTimeout(state.timer);
    state.text += key;
    state.timer = window.setTimeout(() => {
      state.text = "";
    }, TYPEAHEAD_RESET_MS);
    const found = findTypeahead(options, state.text, open ? activeIndex : initialActive(options, currentValue));
    if (found < 0) return;
    if (!open) setOpen(true);
    setActiveIndex(found);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    if (key.length === 1 && key !== " ") {
      jumpByTyping(key);
      return;
    }
    const handled = open ? handleOpenKey(key) : handleClosedKey(key);
    if (handled) event.preventDefault();
  };

  const handleClosedKey = (key: string): boolean => {
    if (key === "Enter" || key === " " || key === "ArrowDown" || key === "ArrowUp") {
      openList();
      return true;
    }
    return false;
  };

  const handleOpenKey = (key: string): boolean => {
    switch (key) {
      case "ArrowDown":
        setActiveIndex((i) => stepEnabled(options, i, 1));
        return true;
      case "ArrowUp":
        setActiveIndex((i) => stepEnabled(options, i, -1));
        return true;
      case "Home":
        setActiveIndex(firstEnabled(options));
        return true;
      case "End":
        setActiveIndex(lastEnabled(options));
        return true;
      case "Enter":
      case " ":
        choose(activeIndex);
        return true;
      case "Escape":
        close();
        return true;
      default:
        return false; // Tab 등은 기본 동작(포커스 이동)에 맡기고 blur에서 닫는다
    }
  };

  return {
    rootRef,
    open,
    activeIndex,
    currentValue,
    selectedOption,
    setActiveIndex,
    toggle: () => (open ? close() : openList()),
    close,
    choose,
    onKeyDown,
  };
}

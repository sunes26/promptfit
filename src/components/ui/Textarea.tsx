"use client";

import { useCallback, useEffect, useRef, type ChangeEvent, type ComponentPropsWithRef } from "react";
import clsx from "clsx";
import { CONTROL_BASE, Field, controlBorder } from "./Field";

export interface TextareaProps extends ComponentPropsWithRef<"textarea"> {
  label: string;
  hint?: string;
  error?: string;
  fieldClassName?: string;
}

/** 입력 길이에 맞춰 높이가 자동으로 늘어나는 여러 줄 입력. */
export function Textarea({
  label,
  hint,
  error,
  required,
  id,
  className,
  fieldClassName,
  rows = 3,
  onChange,
  ref,
  ...rest
}: TextareaProps) {
  const innerRef = useRef<HTMLTextAreaElement | null>(null);

  const resize = useCallback(() => {
    const el = innerRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  useEffect(() => {
    resize();
  }, [resize, rest.value]);

  const setRefs = useCallback(
    (node: HTMLTextAreaElement | null) => {
      innerRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>): void {
    resize();
    onChange?.(event);
  }

  return (
    <Field label={label} id={id} required={required} hint={hint} error={error} className={fieldClassName}>
      {(control) => (
        <textarea
          {...rest}
          {...control}
          ref={setRefs}
          rows={rows}
          required={required}
          onChange={handleChange}
          className={clsx(
            CONTROL_BASE,
            controlBorder(Boolean(error)),
            "min-h-11 resize-none overflow-hidden px-3.5 py-2.5",
            className,
          )}
        />
      )}
    </Field>
  );
}

import type { ComponentPropsWithRef } from "react";
import { ChevronDown } from "lucide-react";
import clsx from "clsx";
import { CONTROL_BASE, Field, controlBorder } from "./Field";

export interface SelectProps extends ComponentPropsWithRef<"select"> {
  label: string;
  hint?: string;
  error?: string;
  fieldClassName?: string;
}

/** 브라우저 기본 select를 쓰되 모양만 입력창과 맞춘다. <option>을 children으로 넘긴다. */
export function Select({
  label,
  hint,
  error,
  required,
  id,
  className,
  fieldClassName,
  children,
  ...rest
}: SelectProps) {
  return (
    <Field label={label} id={id} required={required} hint={hint} error={error} className={fieldClassName}>
      {(control) => (
        <div className="relative">
          <select
            {...rest}
            {...control}
            required={required}
            className={clsx(
              CONTROL_BASE,
              controlBorder(Boolean(error)),
              "h-11 appearance-none pl-3.5 pr-10",
              className,
            )}
          >
            {children}
          </select>
          <ChevronDown
            size={20}
            strokeWidth={1.75}
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary"
          />
        </div>
      )}
    </Field>
  );
}

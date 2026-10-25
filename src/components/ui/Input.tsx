import type { ComponentPropsWithRef } from "react";
import { Search } from "lucide-react";
import clsx from "clsx";
import { CONTROL_BASE, Field, controlBorder } from "./Field";

export interface InputProps extends Omit<ComponentPropsWithRef<"input">, "children"> {
  label: string;
  hint?: string;
  error?: string;
  /** 검색 입력(돋보기 아이콘) */
  variant?: "text" | "search";
  fieldClassName?: string;
}

export function Input({
  label,
  hint,
  error,
  variant = "text",
  required,
  id,
  className,
  fieldClassName,
  type,
  ...rest
}: InputProps) {
  const isSearch = variant === "search";
  return (
    <Field label={label} id={id} required={required} hint={hint} error={error} className={fieldClassName}>
      {(control) => (
        <div className="relative">
          {isSearch ? (
            <Search
              size={20}
              strokeWidth={1.75}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary"
            />
          ) : null}
          <input
            {...rest}
            {...control}
            type={type ?? (isSearch ? "search" : "text")}
            required={required}
            className={clsx(
              CONTROL_BASE,
              controlBorder(Boolean(error)),
              "h-11 px-3.5",
              isSearch && "pl-10",
              className,
            )}
          />
        </div>
      )}
    </Field>
  );
}

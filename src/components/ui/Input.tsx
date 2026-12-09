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
  "aria-describedby": extraDescribedBy,
  "aria-invalid": extraInvalid,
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
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-tertiary"
            />
          ) : null}
          <input
            {...rest}
            {...control}
            // 폼 전체 오류처럼 Field 밖의 안내문도 이어 붙일 수 있게 Field가 만든 값과 합친다.
            aria-describedby={[control["aria-describedby"], extraDescribedBy].filter(Boolean).join(" ") || undefined}
            aria-invalid={control["aria-invalid"] ?? extraInvalid}
            type={type ?? (isSearch ? "search" : "text")}
            required={required}
            className={clsx(
              CONTROL_BASE,
              controlBorder(Boolean(error)),
              "h-12 px-4",
              isSearch && "pl-11",
              className,
            )}
          />
        </div>
      )}
    </Field>
  );
}

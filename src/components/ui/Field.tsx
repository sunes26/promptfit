import { useId, type ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import clsx from "clsx";

export interface FieldControlProps {
  id: string;
  "aria-describedby": string | undefined;
  "aria-invalid": true | undefined;
  "aria-required": true | undefined;
}

export interface FieldProps {
  label: string;
  /** 외부에서 id를 정할 때 */
  id?: string;
  required?: boolean;
  hint?: string;
  /** 오류 문구: 무엇이 틀렸는지 + 어떻게 고치는지 */
  error?: string;
  className?: string;
  children: (control: FieldControlProps) => ReactNode;
}

/** 라벨(위) + 입력 + 도움말/오류. aria-describedby·aria-invalid를 연결해 준다. */
export function Field({ label, id, required, hint, error, className, children }: FieldProps) {
  const autoId = useId();
  const controlId = id ?? autoId;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={clsx("flex flex-col gap-1.5", className)}>
      <label htmlFor={controlId} className="text-label font-bold text-text-primary">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-0.5 text-error-strong">
            *
          </span>
        ) : null}
        {required ? <span className="sr-only"> (필수)</span> : null}
      </label>
      {children({
        id: controlId,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        "aria-required": required ? true : undefined,
      })}
      {hint ? (
        <p id={hintId} className="text-caption text-text-secondary">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="flex items-start gap-1.5 text-label leading-[1.5] text-error-strong">
          <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" className="mt-px shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

/**
 * Input·Textarea·Select가 공유하는 테두리/초점 클래스 (키트 29:5: 높이 48·모서리 12).
 * 테두리는 시안 #D5DBE8(1.4:1) 대신 3:1을 넘는 border-input을 쓴다(입력칸 경계 대비).
 * 초점·오류는 테두리 1px + 같은 색 ring 1px로 2px처럼 보이게 해서 글자가 밀리지 않는다.
 */
export const CONTROL_BASE =
  "w-full rounded-button border bg-bg-card text-body-sm text-text-primary placeholder:text-text-placeholder " +
  "transition-shadow focus:border-accent focus:shadow-focus focus:outline-none focus:ring-1 focus:ring-accent " +
  "disabled:cursor-not-allowed disabled:bg-bg-surface disabled:text-text-disabled";

export function controlBorder(hasError: boolean): string {
  return hasError ? "border-error ring-1 ring-error focus:border-error focus:ring-error" : "border-border-input";
}

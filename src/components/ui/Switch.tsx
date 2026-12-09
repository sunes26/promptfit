import { cn } from "./cn";

export interface SwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** 스크린 리더가 읽는 이름. 화면에 보이는 제목과 같게 둔다. */
  label: string;
  disabled?: boolean;
}

/** 켜짐/꺼짐 스위치. 시안 키트(Toggle)의 크기: 44×26. 누르는 영역은 44px 높이를 지킨다. */
export function Switch({ checked, onChange, label, disabled = false }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="group inline-flex min-h-11 shrink-0 items-center disabled:opacity-50"
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative h-[26px] w-11 rounded-full transition-colors",
          checked ? "bg-accent" : "bg-bg-surface-2",
        )}
      >
        <span
          className={cn(
            "absolute top-[3px] size-5 rounded-full bg-bg-card shadow-card transition-[left]",
            checked ? "left-[21px]" : "left-[3px]",
          )}
        />
      </span>
    </button>
  );
}

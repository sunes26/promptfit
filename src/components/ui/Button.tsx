import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

/**
 * primary=파랑 채움, dark=잉크 채움, secondary=흰 바탕+테두리(Outline), ghost=글자만,
 * white=흰 채움+파랑 글자(파란 배너 위 전용), teal=teal-strong 채움+흰 글자(요청·정답 계열)
 */
export type ButtonVariant = "primary" | "dark" | "secondary" | "ghost" | "white" | "teal";
export type ButtonSize = "md" | "lg";

interface ButtonBaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

export interface ButtonAsLinkProps extends ButtonBaseProps {
  href: string;
  prefetch?: boolean;
  onClick?: () => void;
  "aria-label"?: string;
}

export interface ButtonAsButtonProps
  extends ButtonBaseProps,
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof ButtonBaseProps> {
  href?: undefined;
}

export type ButtonProps = ButtonAsLinkProps | ButtonAsButtonProps;

// 4안 키트(29:5): Primary·Dark·Outline·Disabled, 모서리 12, 15px 굵게, 좌우 24
const VARIANT: Record<ButtonVariant, string> = {
  primary: "border border-transparent bg-accent text-text-inverse hover:bg-accent-strong",
  dark: "border border-transparent bg-bg-inverse text-text-inverse hover:bg-bg-inverse/90",
  secondary: "border border-border-strong bg-bg-card text-text-primary hover:border-text-tertiary hover:bg-bg-surface",
  ghost: "border border-transparent bg-transparent text-text-primary hover:bg-bg-surface",
  white: "border border-transparent bg-bg-card text-accent-strong hover:bg-accent-weak",
  // 시안의 틸(#0e9f8e)은 흰 글자 대비가 AA 미달이라 한 단계 진한 teal-strong을 쓴다(5.09:1).
  teal: "border border-transparent bg-teal-strong text-text-inverse hover:bg-teal-strong/90",
};

/** 꺼진 버튼은 Line 바탕으로 눌리지 않아 보이게 하되 글자는 Gray(대비 5:1)로 읽히게 한다. */
const DISABLED = "pointer-events-none border-transparent bg-bg-surface-2 text-text-secondary";

const SIZE: Record<ButtonSize, string> = {
  md: "min-h-11 px-5 text-body-sm",
  lg: "min-h-13 px-6 text-body-sm",
};

export function buttonClasses(
  variant: ButtonVariant,
  size: ButtonSize,
  disabled: boolean,
  className?: string,
): string {
  return cn(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-button font-bold leading-none transition-colors",
    disabled ? DISABLED : VARIANT[variant],
    SIZE[size],
    className,
  );
}

export function Button(props: ButtonProps) {
  const {
    variant = "primary",
    size = "md",
    leadingIcon,
    trailingIcon,
    disabled = false,
    className,
    children,
    ...rest
  } = props;
  const classes = buttonClasses(variant, size, disabled, className);
  const content = (
    <>
      {leadingIcon}
      <span>{children}</span>
      {trailingIcon}
    </>
  );

  if (typeof rest.href === "string") {
    const { href, prefetch, onClick } = rest as Omit<ButtonAsLinkProps, keyof ButtonBaseProps>;
    return (
      <Link
        href={href}
        prefetch={prefetch}
        onClick={onClick}
        className={classes}
        aria-label={rest["aria-label"]}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : undefined}
      >
        {content}
      </Link>
    );
  }

  const { type = "button", ...buttonRest } = rest as Omit<ButtonAsButtonProps, keyof ButtonBaseProps>;
  return (
    <button {...buttonRest} type={type} disabled={disabled} className={classes}>
      {content}
    </button>
  );
}

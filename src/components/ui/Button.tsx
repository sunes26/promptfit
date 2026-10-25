import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

export type ButtonVariant = "primary" | "secondary" | "ghost";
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

const VARIANT: Record<ButtonVariant, string> = {
  primary: "border border-transparent bg-accent text-text-inverse hover:bg-accent-strong",
  secondary: "border border-border-strong bg-bg-card text-text-primary hover:bg-bg-surface",
  ghost: "border border-transparent bg-transparent text-text-primary hover:bg-bg-surface",
};

const SIZE: Record<ButtonSize, string> = {
  md: "min-h-11 px-4 text-body-sm",
  lg: "min-h-13 px-6 text-body",
};

export function buttonClasses(
  variant: ButtonVariant,
  size: ButtonSize,
  disabled: boolean,
  className?: string,
): string {
  return cn(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control font-semibold transition-colors",
    VARIANT[variant],
    SIZE[size],
    disabled && "pointer-events-none opacity-40",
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

import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "./cn";

export interface CardProps {
  children: ReactNode;
  /** 주면 카드 전체가 링크가 된다 */
  href?: string;
  className?: string;
}

const BASE = "block rounded-card border border-border-default bg-bg-card px-6 py-6 sm:px-7";

export function Card({ children, href, className }: CardProps) {
  if (href) {
    return (
      <Link href={href} className={cn(BASE, "hover:border-border-strong hover:bg-bg-surface", className)}>
        {children}
      </Link>
    );
  }
  return <div className={cn(BASE, className)}>{children}</div>;
}

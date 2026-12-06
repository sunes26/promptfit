import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "./cn";

/** flat=모서리 10·그림자 없음, raised=모서리 14·옅은 그림자(기본), image=모서리 26·그림자 0.1 */
export type CardVariant = "flat" | "raised" | "image";

export interface CardProps {
  children: ReactNode;
  /** 주면 카드 전체가 링크가 된다 */
  href?: string;
  className?: string;
  variant?: CardVariant;
}

const VARIANT: Record<CardVariant, string> = {
  flat: "rounded-control",
  raised: "rounded-card shadow-card",
  image: "rounded-image shadow-image",
};

const BASE = "block border border-border-default bg-bg-card p-[22px] sm:p-6";

export function Card({ children, href, className, variant = "raised" }: CardProps) {
  const classes = cn(BASE, VARIANT[variant], className);
  if (href) {
    return (
      <Link href={href} className={cn(classes, "transition-colors hover:border-accent-border")}>
        {children}
      </Link>
    );
  }
  return <div className={classes}>{children}</div>;
}

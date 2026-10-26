import type { ElementType, ReactNode } from "react";
import { cn } from "@/components/ui/cn";

interface ContainerProps {
  as?: ElementType;
  className?: string;
  children: ReactNode;
}

/**
 * 콘텐츠 폭 1200 + 양옆 여백. 여백을 max-width 밖에 더해서
 * 1024~1264px 사이에서도 글이 화면 끝에 붙지 않게 한다.
 */
const BASE =
  "mx-auto w-full max-w-[calc(var(--container-content)+40px)] px-5 md:max-w-[calc(var(--container-content)+64px)] md:px-8";

export function Container({ as: Tag = "div", className, children }: ContainerProps) {
  return <Tag className={cn(BASE, className)}>{children}</Tag>;
}

import type { ElementType, ReactNode } from "react";
import { cn } from "@/components/ui/cn";

interface ContainerProps {
  as?: ElementType;
  className?: string;
  children: ReactNode;
}

/**
 * 콘텐츠 폭 1296(1440 기준 좌우 72) + 양옆 여백. 모바일 20, 태블릿 32, 1280 이상 72.
 * 여백을 max-width 밖에 더해서 중간 폭에서도 글이 화면 끝에 붙지 않게 한다.
 */
const BASE =
  "mx-auto w-full max-w-[calc(var(--container-content)+144px)] px-5 md:px-8 xl:px-[72px]";

export function Container({ as: Tag = "div", className, children }: ContainerProps) {
  return <Tag className={cn(BASE, className)}>{children}</Tag>;
}

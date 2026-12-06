import Link from "next/link";
import { SITE } from "@/lib/site";
import { cn } from "@/components/ui/cn";

interface LogoProps {
  className?: string;
  /** false면 파란 P 상자 없이 글자만 (푸터) */
  showMark?: boolean;
  /** true면 최소 높이 44를 빼고 글자 높이만 차지한다(푸터처럼 다른 큰 터치 영역이 없는 곳) */
  compact?: boolean;
}

/** 4안 로고: 파란 사각(모바일 28·r8 / 데스크톱 32·r9)에 흰 "P" + "프롬핏" 아주 굵게. */
export function Logo({ className, showMark = true, compact = false }: LogoProps) {
  return (
    <Link
      href="/"
      aria-label={`${SITE.name} 홈`}
      className={cn("inline-flex items-center gap-2.5", !compact && "min-h-11", className)}
    >
      {showMark ? (
        <span
          aria-hidden="true"
          className="inline-flex size-7 items-center justify-center rounded-[8px] bg-accent text-base font-black leading-none text-text-inverse md:size-8 md:rounded-[9px] md:text-lg"
        >
          P
        </span>
      ) : null}
      <span className="text-[19px] font-black leading-none tracking-[-0.03em] text-text-primary md:text-[22px]">
        {SITE.name}
      </span>
    </Link>
  );
}

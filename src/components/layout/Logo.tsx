import { SITE } from "@/lib/site";
import { cn } from "@/components/ui/cn";
import { BrandMark } from "./BrandMark";
import { IntentPrefetchLink } from "./IntentPrefetchLink";

interface LogoProps {
  className?: string;
  /** false면 파란 마크 상자 없이 글자만 (푸터) */
  showMark?: boolean;
  /** true면 최소 높이 44를 빼고 글자 높이만 차지한다(푸터처럼 다른 큰 터치 영역이 없는 곳) */
  compact?: boolean;
}

/**
 * 4안 로고: 파란 사각(모바일 28·r8 / 데스크톱 32·r9)에 흰 "Speech P" 마크 + "프롬핏" 아주 굵게.
 * 접근 가능한 이름은 보이는 글로 시작해야 해서(WCAG 2.5.3) aria-label 대신 화면에 안 보이는 " 홈"을 덧붙인다.
 */
export function Logo({ className, showMark = true, compact = false }: LogoProps) {
  return (
    <IntentPrefetchLink
      href="/"
      className={cn("inline-flex items-center gap-2.5", !compact && "min-h-11", className)}
    >
      {showMark ? (
        <span
          aria-hidden="true"
          className="inline-flex size-7 items-center justify-center rounded-[8px] bg-accent md:size-8 md:rounded-[9px]"
        >
          <BrandMark className="size-[72%] text-text-inverse" />
        </span>
      ) : null}
      <span className="text-[1.1875rem] font-black leading-none tracking-[-0.03em] text-text-primary md:text-[1.375rem]">
        {SITE.name}
      </span>
      <span className="sr-only"> 홈</span>
    </IntentPrefetchLink>
  );
}

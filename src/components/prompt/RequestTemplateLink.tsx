import Link from "next/link";
import { cn } from "@/components/ui/cn";

/** 템플릿 요청 폼(코스 페이지 아래)으로 가는 주소. */
export const REQUEST_HREF = "/courses#course-request";

/** 틸 채움 버튼. 흰 글자 대비(AA)를 맞추려고 시안의 틸보다 한 단계 진한 teal-strong을 쓴다. */
export function RequestTemplateLink({ className }: { className?: string }) {
  return (
    <Link
      href={REQUEST_HREF}
      className={cn(
        "inline-flex min-h-11 items-center justify-center rounded-button bg-teal-strong px-[22px] text-body-sm font-bold leading-none text-text-inverse transition-colors hover:bg-teal-strong/90",
        className,
      )}
    >
      템플릿 요청하기
    </Link>
  );
}

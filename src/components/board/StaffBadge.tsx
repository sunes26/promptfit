import { cn } from "@/components/ui/cn";

interface StaffBadgeProps {
  className?: string;
}

/**
 * '운영진' 배지(Figma 146:487). 모양은 댓글의 '글쓴이' 배지와 같고 색만 강조색.
 * 표시 여부는 반드시 서버 역할에서 온 isStaff로 정한다(닉네임으로 판단 금지).
 */
export function StaffBadge({ className }: StaffBadgeProps) {
  return (
    <span
      className={cn(
        "inline-block shrink-0 rounded-[4px] border border-accent-border bg-accent-weak px-[5px] py-px text-[0.625rem] font-medium leading-[1.4] text-accent-strong md:px-1.5 md:text-[0.6875rem]",
        className,
      )}
    >
      운영진
    </span>
  );
}

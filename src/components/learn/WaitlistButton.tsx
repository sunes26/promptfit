"use client";

import { Bell, Check } from "lucide-react";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/Button";
import { useHydrated, useProgress } from "@/lib/progress/hooks";
import { progressStore } from "@/lib/progress/store";

export interface WaitlistButtonProps {
  courseId: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  /** 버튼 아래 안내 글을 보일지 */
  showNote?: boolean;
}

const NOTE = "로그인 기능이 열리면 알림을 보내 드려요";

export function WaitlistButton({
  courseId,
  variant = "secondary",
  size = "md",
  className,
  showNote = true,
}: WaitlistButtonProps) {
  const progress = useProgress();
  const hydrated = useHydrated();
  const subscribed = hydrated && progress.waitlist.includes(courseId);

  return (
    <div className={className}>
      <Button
        variant={subscribed ? "secondary" : variant}
        size={size}
        className="w-full"
        aria-pressed={subscribed}
        leadingIcon={
          subscribed ? (
            <Check aria-hidden="true" strokeWidth={2} className="size-4" />
          ) : (
            <Bell aria-hidden="true" strokeWidth={1.75} className="size-4" />
          )
        }
        onClick={() => {
          progressStore.toggleWaitlist(courseId);
        }}
      >
        {subscribed ? "알림 신청됨" : "공개되면 알림 받기"}
      </Button>
      {showNote ? <p className="mt-2 text-caption text-text-secondary">{NOTE}</p> : null}
      <p role="status" className="sr-only">
        {subscribed ? "알림을 신청했어요" : ""}
      </p>
    </div>
  );
}

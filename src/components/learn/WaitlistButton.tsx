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

/** 이 버튼은 이 브라우저(로그인하면 계정)에 표시만 남긴다. 실제 메일은 알림 설정의 새 코스 알림이 보낸다. */
const NOTE = "메일로 받으려면 로그인한 뒤 알림 설정에서 '새 코스·가이드 알림'을 켜 주세요";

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

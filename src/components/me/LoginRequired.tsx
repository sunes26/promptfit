"use client";

import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/Button";

/** 활동·설정은 계정이 있어야 보인다. 로그인하면 이 자리로 돌아온다. */
export function LoginRequired({ what }: { what: string }) {
  const pathname = usePathname();
  const next = encodeURIComponent(pathname);
  return (
    <div className="flex flex-col items-start gap-4 rounded-card bg-bg-surface p-6 md:p-8">
      <div>
        <p className="text-h3 font-bold text-text-primary">로그인하면 {what}을 볼 수 있어요</p>
        <p className="mt-1.5 text-body-sm text-text-secondary">
          학습 기록은 로그인하지 않아도 이 브라우저에 저장돼요.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button href={`/login?next=${next}`}>로그인</Button>
        <Button href="/signup" variant="secondary">
          회원가입
        </Button>
      </div>
    </div>
  );
}

/** 계정 정보를 읽는 동안 자리만 잡는다. */
export function AccountPlaceholder({ label }: { label: string }) {
  return <div role="status" aria-label={`${label} 불러오는 중`} className="min-h-64 rounded-card bg-bg-surface" />;
}

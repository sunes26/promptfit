"use client";

import Link from "next/link";
import { CircleAlert, CircleArrowUp, CircleCheck, CircleDot, CircleEllipsis, type LucideIcon } from "lucide-react";
import { useHydrated } from "@/lib/progress";
import { useSyncStatus, type SyncStatus } from "@/lib/progress/sync-status";

/** 상태별 아이콘·색·문구(Figma 52 / 52-M). */
const VIEW: Record<SyncStatus, { Icon: LucideIcon; tone: string; text: string }> = {
  off: { Icon: CircleDot, tone: "text-text-tertiary", text: "이 브라우저에만 저장돼요." },
  loading: { Icon: CircleEllipsis, tone: "text-text-tertiary", text: "계정 기록을 불러오는 중이에요." },
  pending: { Icon: CircleArrowUp, tone: "text-accent", text: "계정에 저장하는 중이에요." },
  saving: { Icon: CircleArrowUp, tone: "text-accent", text: "계정에 저장하는 중이에요." },
  saved: { Icon: CircleCheck, tone: "text-accent", text: "계정에 저장됨 · 다른 기기에서도 이어서 볼 수 있어요." },
  offline: {
    Icon: CircleAlert,
    tone: "text-warning-strong",
    text: "인터넷 연결이 끊겼어요. 이 브라우저에 두었다가 연결되면 계정에 저장할게요.",
  },
  error: {
    Icon: CircleAlert,
    tone: "text-pen-red",
    text: "계정에 저장하지 못했어요. 이 브라우저에는 남아 있고, 잠시 뒤 다시 시도할게요.",
  },
};

const LOGIN_HREF = `/login?next=${encodeURIComponent("/me")}`;

/** /me 맨 위 한 줄: 학습 기록이 어디에 저장되는지(이 브라우저 / 계정). */
export function SyncStatusLine() {
  const status = useSyncStatus();
  const hydrated = useHydrated();
  const { Icon, tone, text } = VIEW[status];
  return (
    <p role="status" aria-live="polite" className="flex min-h-6 items-start gap-2 text-body-sm text-text-secondary">
      {hydrated ? (
        <>
          <Icon size={18} aria-hidden="true" className={`mt-0.5 shrink-0 ${tone}`} />
          <span>
            {text}
            {status === "off" ? (
              <>
                {" "}
                <Link href={LOGIN_HREF} className="font-medium text-accent underline underline-offset-2">
                  로그인하면 다른 기기에서도 이어져요
                </Link>
              </>
            ) : null}
          </span>
        </>
      ) : null}
    </p>
  );
}
